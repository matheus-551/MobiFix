const tarefas = new Set<() => Promise<void>>();

let encerramento: Promise<void> | null = null;

export function antesDeSair(tarefa: () => Promise<void>) {
    tarefas.add(tarefa);

    return () => {
        tarefas.delete(tarefa);
    };
}

export function prepararSaida(): Promise<void> {
    if (encerramento) return encerramento;

    encerramento = Promise.allSettled([...tarefas].map((tarefa) => tarefa()))
        .then(() => undefined)
        .finally(() => {
            encerramento = null;
        });

    return encerramento;
}
