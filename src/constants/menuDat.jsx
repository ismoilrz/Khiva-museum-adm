import { BriefcaseBusiness, ChartNoAxesCombined, Images, Megaphone, Newspaper, PlayingCardsFan, Send, ShieldCheck, Tags, TicketCheck, Users } from "lucide-react";

export const MenuData = [
    {
        id: 1,
        label: "Bosh menyu",
        icon: <ChartNoAxesCombined />,
        path: "/"
    },
    {
        id: 2,
        label: "Xodimlar",
        icon: <BriefcaseBusiness />,
        path: "/employes"
    },
    {
        id: 3,
        label: "Kallektsiyalar",
        icon: <PlayingCardsFan />,
        path: "/collections"
    },
    {
        id: 4,
        label: "Yangiliklar",
        icon: <Newspaper />,
        path: "/news"
    },
    {
        id: 5,
        label: "E'lonlar",
        icon: <Megaphone />,
        path: "/announcements",
    },
    {
        id: 6,
        label: "Galereya",
        icon: <Images />,
        path: "/gallery"
    },
    {
        id: 7,
        label: "Foydalanuvchilar",
        icon: <Users />,
        path: "/users"
    },
    {
        id: 8,
        label: "So'rovlar",
        icon: <Send />,
        path: "/requests"
    },
    {
        id: 9,
        label: "Chipta Tariflari",
        icon: <Tags />,
        path: "/tickets"
    },
    {
        id: 10,
        label: "Sotilgan Chiptalar",
        icon: <TicketCheck />,
        path: "/ordertickets",
    },
    {
        id: 11,
        label: "Adminlar",
        icon: <ShieldCheck />,
        path: "/admins"
    },
    
]