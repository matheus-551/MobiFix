"""
Regera api/src/test/resources/assistente/normalizacao.csv a partir da função normalizar() do treinar.py.

O teste NormalizadorTextoTest (Java) lê esse arquivo e prova que a normalização do Java é idêntica à do Python.
Rode este script SEMPRE que mudar a normalização em um dos lados, e então rode o teste.

Uso:
    python gerar_fixture_normalizacao.py
"""
import base64
from pathlib import Path

from treinar import normalizar

DESTINO = Path(__file__).parent.parent / "api" / "src" / "test" / "resources" / "assistente" / "normalizacao.csv"

CASOS = [
    "Meu CARRO faz barulho quando passo em buracos!",
    "Suspensão dianteira — está \"batendo\"",
    "Troca de óleo e filtro, preço?",
    "Ar-condicionado não gela (Fiat Uno 2012)",
    "ação ção ões ü ñ ç Ç É Ê À Ã Õ",
    "  muitos    espaços\te\ttabs\ne quebras  ",
    "freio\r\nnão\r\nresponde",
    "pneu 175/70 R13 careca",
    "caminhão não sobe a serra!!!",
    "moto falhando no motor 😡🔥",
    "ﬁm do ø å æ ß İ",
    "texto\u00a0com\u00a0espaço\u00a0não\u00a0separável",
    "ÓLEO vazando, cheiro de gasolina?",
    "123 456 abc-def_ghi",
    "",
    "   ",
    "!!!???",
    "e-mail: joao@teste.com",
    "Direção hidráulica pesada",
    "Bateria arriou; não pega de manhã",
    "câmbio automático dando tranco",
    "ônibus com embreagem patinando",
    "VAN com vazamento no radiador",
    "Ｆｕｌｌｗｉｄｔｈ ＡＢＣ １２３",
    "Café com leite, açúcar e pão",
]


def main():
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    with open(DESTINO, "w", encoding="utf-8", newline="\n") as arquivo:
        for caso in CASOS:
            entrada = base64.b64encode(caso.encode("utf-8")).decode("ascii")
            arquivo.write(f"{entrada}\t{normalizar(caso)}\n")
    print(f"{len(CASOS)} casos gravados em {DESTINO}")


if __name__ == "__main__":
    main()
