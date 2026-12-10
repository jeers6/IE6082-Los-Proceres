
import { lazy } from 'react'
import { Routes, Route } from 'react-router-dom'

import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import News from './pages/News.jsx'
import NewsDetail from './pages/NewsDetail.jsx'
import NotFound from './pages/NotFound.jsx'

const Academics = lazy(() => import('./pages/Academics.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'))
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Gallery = lazy(() => import('./pages/Gallery.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const Campus = lazy(() => import('./pages/Campus.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="nosotros" element={<About />} />
        <Route path="oferta-educativa" element={<Academics />} />
        <Route path="noticias" element={<News />} />
        <Route path="noticias/:id" element={<NewsDetail />} />
        <Route path="galeria" element={<Gallery />} />
        <Route path="contacto" element={<Contact />} />
        <Route path="iniciar-sesion" element={<Login />} />
        <Route path="registrarse" element={<Register />} />
        <Route path="recuperar-contrasena" element={<ForgotPassword />} />
        <Route path="restablecer-contrasena" element={<ResetPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="panel" element={<Dashboard />} />
          <Route path="campus" element={<Campus />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['administrador']} />}>
          <Route path="admin" element={<Admin />} />
        </Route>

        {import.meta.env.VITE_CAMPUS_DEMO === 'true' && <Route path="campus-demo" element={<Campus demo />} />}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
