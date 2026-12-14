import AreaLayout from '../../components/AreaLayout';
import AssistenteFlutuante from '../../components/AssistenteFlutuante';

export default function Layout() {
    return (
        <>
            <AreaLayout
                abas={[
                    {
                        nome: 'index',
                        titulo: 'Início',
                        icone: 'home-outline',
                        oculta: false,
                    },
                    {
                        nome: 'buscar',
                        titulo: 'Buscar',
                        icone: 'search-outline',
                        oculta: false,
                    },
                    {
                        nome: 'agendamentos',
                        titulo: 'Meus agendamentos',
                        rotulo: 'Agenda',
                        icone: 'calendar-outline',
                        oculta: false,
                    },
                    {
                        nome: 'veiculos',
                        titulo: 'Veículos',
                        icone: 'car-outline',
                        oculta: false,
                    },
                    {
                        nome: 'perfil',
                        titulo: 'Perfil',
                        icone: 'person-outline',
                        oculta: false,
                    },
                    {
                        nome: 'prestador',
                        titulo: 'Oficina',
                        icone: 'business-outline',
                        oculta: true,
                    },
                    {
                        nome: 'agendar',
                        titulo: 'Agendar',
                        icone: 'calendar-outline',
                        oculta: true,
                    },
                    {
                        nome: 'agendamento',
                        titulo: 'Agendamento',
                        icone: 'calendar-outline',
                        oculta: true,
                    },
                    {
                        nome: 'avaliar',
                        titulo: 'Avaliar',
                        icone: 'star-outline',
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
            <AssistenteFlutuante />
        </>
    );
}
