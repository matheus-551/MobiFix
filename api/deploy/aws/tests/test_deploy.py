"""Exercita a troca de JAR em diretorios temporarios, sem root, Java ou systemd reais."""

import os
from pathlib import Path
import subprocess
import tempfile
import unittest


class DeployTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.application = self.root / "application"
        self.incoming = self.root / "incoming"
        self.commands = self.root / "commands"
        for directory in [self.application / "releases", self.incoming, self.commands]:
            directory.mkdir(parents=True)

        # Somente adapta caminhos e privilegios para o sandbox do teste.
        source = Path(__file__).resolve().parents[1] / "deploy.sh"
        script = source.read_text().replace("$EUID -ne 0 || ", "")
        script = script.replace("/opt/mobifix", str(self.application))
        script = script.replace("/var/lib/mobifix-deploy", str(self.incoming))
        script = script.replace("/run/lock/mobifix-deploy.lock", str(self.root / "lock"))
        script = script.replace("/usr/bin/jar", "fake-jar")
        script = script.replace("install -o root -g mobifix -m 0640", "cp")
        self.script = self.root / "deploy.sh"
        self.script.write_text(script)

        wrappers = {
            "systemctl": '#!/bin/sh\necho "$*" >>"$COMMAND_LOG"\nexit 0\n',
            "fake-jar": "#!/bin/sh\nexit 0\n",
            "sleep": "#!/bin/sh\nexit 0\n",
            "curl": '#!/bin/sh\n[ "$(readlink "$APPLICATION/current.jar")" != "$BAD_JAR" ]\n',
        }
        for name, content in wrappers.items():
            executable = self.commands / name
            executable.write_text(content)
            executable.chmod(0o755)

        self.good = "a" * 40
        self.bad = "b" * 40
        for revision in [self.good, self.bad]:
            (self.incoming / f"api-{revision}.jar").write_text("dummy artifact")
        self.current = self.application / "current.jar"
        self.environment = dict(
            os.environ,
            PATH=str(self.commands) + ":" + os.environ["PATH"],
            APPLICATION=str(self.application),
            BAD_JAR=str(self.release(self.bad)),
            COMMAND_LOG=str(self.root / "commands.log"),
        )

    def release(self, revision):
        return self.application / "releases" / f"api-{revision}.jar"

    def deploy(self, revision):
        return subprocess.run(
            ["bash", str(self.script), revision],
            env=self.environment,
            capture_output=True,
            text=True,
            timeout=10,
        )

    def test_first_failure_does_not_create_self_link_and_next_deploy_recovers(self):
        result = self.deploy(self.bad)
        self.assertEqual(1, result.returncode)
        self.assertEqual(self.release(self.bad), self.current.resolve())
        self.assertIn("Sem versao anterior", result.stderr)
        self.assertIn("stop mobifix-api.service", (self.root / "commands.log").read_text())

        # Reproduz tambem o link circular deixado pelo publicador anterior.
        self.current.unlink()
        self.current.symlink_to(self.current)
        result = self.deploy(self.good)
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertEqual(self.release(self.good), self.current.resolve())

    def test_failed_update_restores_existing_version(self):
        result = self.deploy(self.good)
        self.assertEqual(0, result.returncode, result.stderr)
        result = self.deploy(self.bad)
        self.assertEqual(1, result.returncode)
        self.assertEqual(self.release(self.good), self.current.resolve())
        self.assertIn("Versao anterior restaurada", result.stderr)


if __name__ == "__main__":
    unittest.main()
