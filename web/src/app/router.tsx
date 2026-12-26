import { createBrowserRouter } from 'react-router';
import { RootLayout } from './RootLayout';
import { TodayPage } from '@/pages/TodayPage';
import { AgendaPage } from '@/pages/AgendaPage';
import { ActivityDetailPage } from '@/pages/ActivityDetailPage';
import { CompletedActivitiesPage } from '@/pages/CompletedActivitiesPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { CoursesPage } from '@/pages/CoursesPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';

export const appRoutes = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'agenda', element: <AgendaPage /> },
      { path: 'completed', element: <CompletedActivitiesPage /> },
      { path: 'activities/:id', element: <ActivityDetailPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
  {
    path: '/welcome',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
];

export const router = createBrowserRouter(appRoutes);
