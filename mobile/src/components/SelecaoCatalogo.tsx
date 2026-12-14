import ChipSelect from './ChipSelect';
import type { ItemCatalogo } from '../services/contratos';

export default function SelecaoCatalogo({
    titulo,
    itens,
    valores,
    alterar,
    unica = false,
    veiculos = false,
    permitirTodos = false,
    todosSelecionado = false,
    selecionarTodos,
    textoSelecionadoBranco = false,
}: {
    titulo: string;
    itens: ItemCatalogo[];
    valores: number[];
    alterar: (ids: number[]) => void;
    unica?: boolean;
    veiculos?: boolean;
    permitirTodos?: boolean;
    todosSelecionado?: boolean;
    selecionarTodos?: () => void;
    textoSelecionadoBranco?: boolean;
}) {
    return (
        <ChipSelect
            titulo={titulo}
            veiculos={veiculos}
            opcoes={itens.map((item) => item.nome)}
            selecionadas={itens.filter((item) => valores.includes(item.id)).map((item) => item.nome)}
            opcaoTodos={permitirTodos ? 'Todos os serviços' : undefined}
            todosSelecionado={todosSelecionado}
            selecionarTodos={selecionarTodos}
            textoSelecionadoBranco={textoSelecionadoBranco}
            onChange={(nomes) => {
                const ids = itens.filter((item) => nomes.includes(item.nome)).map((item) => item.id);

                alterar(unica ? ids.filter((id) => !valores.includes(id)) : ids);
            }}
        />
    );
}
