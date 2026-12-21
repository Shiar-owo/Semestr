import { createBrowserRouter } from 'react-router';
import { AppShell } from './AppShell';
import { TodayPage } from '@/pages/TodayPage';
import { AgendaPage } from '@/pages/AgendaPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { CoursesPage } from '@/pages/CoursesPage';
import { RegisterPage } from '@/pages/RegisterPage';

export const appRoutes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'agenda', element: <AgendaPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'courses', element: <CoursesPage /> },
    ],
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
];

export const router = createBrowserRouter(appRoutes);
