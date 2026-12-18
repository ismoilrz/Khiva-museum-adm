import { Bell, BriefcaseBusiness, BriefcasePlus, ChartNoAxesCombined, ClipboardPen, FilePenLine, ImagePlus, Images, ListPlus, Megaphone, Newspaper, NotebookPen, PlayingCardsFan, Send, ServerCog, ServerPlus, ShieldCheck, SquareKanbanPlus, TagPlus, Tags, TicketCheck, UserPen, UserRound, Users } from "lucide-react";
import Admins from "../pages/admins/admins";
import Announcements from "../pages/announcements/announcements";
import Collections from "../pages/collections/collections";
import Dashboard from "../pages/dashboard/dashboard";
import Employes from "../pages/employes/employes";
import Gallery from "../pages/gallery/gallery";
import News from "../pages/news/news";
import Requests from "../pages/requests/requests";
import Tickets from "../pages/tickets/tickets";
import Login from "../pages/login/login";
import AddEmploye from "../pages/AddEmployee/addEmployee";
import EditEmployee from "../pages/EditEmployee/editEmployee";
import AddCollection from "../pages/addCollection/addCollection";
import EditCollection from "../pages/editCollection/editCollection";
import AddNews from "../pages/AddNews/addNews";
import EditNews from "../pages/editNews/editNews";
import Userss from "../pages/users/users";
import AddAnnouncements from "../pages/AddAnnouncements/addAnnouncements";
import EditAnnouncement from "../pages/EditAnnouncements/editAnnouncements";
import AddGallery from "../pages/addGallery/addGallery";
import AddTicket from "../pages/addTicket/addTickets";
import EditTickets from "../pages/editTickets/editTickets";
import TicketOrders from "../pages/orderTickets/orderTickets";
import Profile from "../pages/profile/profile";
import Notifications from "../pages/notifications/Notifications";

export const routes = [
    {
        id: 1,
        path: "/",
        label: "Bosh menyu",
        icon: <ChartNoAxesCombined />,
        element: <Dashboard />
    },
    {
        id: 2,
        path: "/employes",
        label: "Xodimlar",
        icon: <BriefcaseBusiness />,
        element: <Employes />
    },
    {
        id: 3,
        path: "/collections",
        label: "Kolleksiyalar",
        icon: <PlayingCardsFan />,
        element: <Collections />
    },
    {
        id: 4,
        path: "/news",
        label: "Yangiliklar",
        icon: <Newspaper />,
        element: <News />
    },
    {
        id: 5,
        path: "/announcements",
        label: "E'lonlar",
        icon: <Megaphone />,
        element: <Announcements />
    },
    {
        id: 6,
        path: "/gallery",
        label: "Galereya",
        icon: <Images />,
        element: <Gallery />
    },
    {
        id: 7,
        path: "/users",
        label: "Foydalanuvchilar",
        icon: <Users />,
        element: <Userss />
    },
    {
        id: 8,
        path: "/requests",
        label: "So'rovlar",
        icon: <Send />,
        element: <Requests />
    },
    {
        id: 9,
        path: "/tickets",
        label: "Chipta Tariflari",
        icon: <Tags />,
        element: <Tickets />
    },
    {
        id: 10,
        path: "/ordertickets",
        label: "Sotilgan Chiptalar",
        icon: <TicketCheck />,
        element: <TicketOrders />
    },
    {
        id: 11,
        path: "/admins",
        label: "Adminlar",
        icon: <ShieldCheck />,
        element: <Admins /> 
    },
    {
        id: 12,
        path: "/login",
        element: <Login />
    },
    {
        id: 13,
        path: "/employe/add",
        label: "Xodim qo'shish",
        icon: <BriefcasePlus />,
        element: <AddEmploye />
    },
    {
        id: 14,
        path: "/employe/edit/:id",
        label: "Xodimni tahrirlash",
        icon: <UserPen />,
        element: <EditEmployee />
    },
    {
        id: 15,
        path: "/collection/add",
        label: "Kolleksiya qo'shish",
        icon: <ServerPlus />,
        element: <AddCollection />
    },
    {
        id: 16,
        path: "/collection/edit/:id",
        label: "Kolleksiyani tahrirlash",
        icon: <ServerCog />,
        element: <EditCollection />
    },
    {
        id: 17,
        path: "/news/add",
        label: "Yangilik qo'shish",
        icon: <ListPlus />,
        element: <AddNews />
    },
    {
        id: 18,
        path: "/news/edit/:id",
        label: "Yangiliklarni tahrirlash",
        icon: <FilePenLine />,
        element: <EditNews />
    },
    {
        id: 19,
        path: "/announcements/add",
        label: "E'lon qo'shish",
        icon: <SquareKanbanPlus />,
        element: <AddAnnouncements />   
    },
    {
        id: 20,
        path: "/announcements/edit/:id",
        label: "E'lonlarni tahrirlash",
        icon: <ClipboardPen />,
        element: <EditAnnouncement />
    },
    {
        id: 21,
        path: "/gallery/add",
        label: "Rasm qo'shish",
        icon: <ImagePlus />,
        element: <AddGallery />
    },
    {
        id: 22,
        path: "/tickets/add",
        label: "Chipta qo'shish",
        icon: <TagPlus />,
        element: <AddTicket />
    },
    {
        id: 23,
        path: "/tickets/edit/:id",
        label: "Chipta tarifini tahrirlash",
        icon: <NotebookPen />,
        element: <EditTickets />
    },
    {
        id: 24,
        path: "/profile",
        label: "Profil",
        icon: <UserRound />,
        element: <Profile />
    },
    {
        id: 25,
        path: "/notifications",
        label: "Bildirishnomalar",
        icon: <Bell />,
        element: <Notifications />,
    }
]