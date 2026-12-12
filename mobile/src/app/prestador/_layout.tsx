import AreaLayout from '../../components/AreaLayout';

export default function Layout() {
    return (
        <AreaLayout
            inicio="/prestador"
            abas={[
                {
                    nome: 'index',
                    titulo: 'Início',
                    icone: 'home-outline',
                    oculta: false,
                },
                {
                    nome: 'solicitacoes',
                    titulo: 'Solicitações',
                    icone: 'list-outline',
                    oculta: false,
                },
                {
                    nome: 'agenda',
                    titulo: 'Agenda',
                    icone: 'calendar-outline',
                    oculta: false,
                },
                {
                    nome: 'perfil',
                    titulo: 'Perfil',
                    icone: 'person-outline',
                    oculta: false,
                },
                {
                    nome: 'historico',
                    titulo: 'Histórico',
                    icone: 'time-outline',
                    oculta: true,
                },
                {
                    nome: 'solicitacao',
                    titulo: 'Solicitação',
                    icone: 'list-outline',
                    oculta: true,
                },
                {
                    nome: 'avaliacoes',
                    titulo: 'Avaliações',
                    icone: 'star-outline',
                    oculta: true,
                },
                {
                    nome: 'perfil-profissional',
                    titulo: 'Oficina',
                    icone: 'business-outline',
                    oculta: true,
                },
                {
                    nome: 'notificacoes',
                    titulo: 'Notificações',
                    icone: 'notifications-outline',
                    oculta: true,
                },
                {
                    nome: 'chat',
                    titulo: 'Chat',
                    icone: 'chatbubble-outline',
                    oculta: true,
                },
            ]}
        />
    );
}
