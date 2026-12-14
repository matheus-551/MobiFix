/**
 * Canal mínimo para telas pedirem a abertura do assistente flutuante (por exemplo, o atalho da aba Buscar)
 * sem depender de rota própria nem de contexto React.
 */
type Ouvinte = () => void;

const ouvintes = new Set<Ouvinte>();

export function abrirAssistente() {
    ouvintes.forEach((ouvinte) => ouvinte());
}

export function aoPedirAbertura(ouvinte: Ouvinte) {
    ouvintes.add(ouvinte);

    return () => {
        ouvintes.delete(ouvinte);
    };
}
