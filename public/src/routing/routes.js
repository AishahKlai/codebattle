/**
 * Таблица маршрутов приложения.
 *   auth: true      — только после входа
 *   roles: [...]    — только для этих ролей
 *   guestOnly: true — только для гостей (вход / регистрация)
 */
import HomePage from '../pages/HomePage.js';
import LoginPage from '../pages/LoginPage.js';
import RegisterPage from '../pages/RegisterPage.js';
import AcademyPage from '../pages/AcademyPage.js';
import TopicPage from '../pages/TopicPage.js';
import PracticePage from '../pages/PracticePage.js';
import ArenaPage from '../pages/ArenaPage.js';
import MatchPage from '../pages/MatchPage.js';
import BattlePage from '../pages/BattlePage.js';
import JoinPage from '../pages/JoinPage.js';
import ProfilePage from '../pages/ProfilePage.js';
import TeacherPage from '../pages/TeacherPage.js';
import AdminPage from '../pages/AdminPage.js';
import NotFoundPage from '../pages/NotFoundPage.js';

export default [
  { name: 'home',     path: '/',                         page: HomePage,     auth: true },
  { name: 'login',    path: '/login',                    page: LoginPage,    guestOnly: true },
  { name: 'register', path: '/register',                 page: RegisterPage, guestOnly: true },
  { name: 'academy',  path: '/academy',                  page: AcademyPage,  auth: true },
  { name: 'topic',    path: '/academy/:topic',           page: TopicPage,    auth: true },
  { name: 'practice', path: '/academy/:topic/task/:id',  page: PracticePage, auth: true },
  { name: 'arena',    path: '/arena',                    page: ArenaPage,    auth: true },
  { name: 'match',    path: '/arena/match',              page: MatchPage,    auth: true },
  { name: 'battle',   path: '/battle/:code',             page: BattlePage,   auth: true },
  { name: 'join',     path: '/join/:code',               page: JoinPage,     auth: true },
  { name: 'profile',  path: '/profile',                  page: ProfilePage,  auth: true },
  { name: 'teacher',  path: '/teacher',                  page: TeacherPage,  auth: true, roles: ['teacher', 'admin'] },
  { name: 'admin',    path: '/admin',                    page: AdminPage,    auth: true, roles: ['admin'] },
  { name: '404',      path: '/404',                      page: NotFoundPage },
];
