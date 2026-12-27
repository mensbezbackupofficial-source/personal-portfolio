import { HashRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/public/Home";
import { Projects, Businesses } from "./pages/public/Lists";
import Contact from "./pages/public/Contact";
import Admin from "./pages/admin/Admin";
import { PrefsProvider, useT } from "./lib/prefs";
import { Link } from "react-router-dom";
const NotFound = () => { const T = useT(); return <div className="card mx-auto max-w-md text-center"><p>{T.state.notFound}</p><Link to="/" className="btn mt-4">{T.state.home}</Link></div>; };
export default function App() {
  return (<PrefsProvider><HashRouter><Routes><Route element={<Layout />}>
    <Route index element={<Home />} /><Route path="projects" element={<Projects />} />
    <Route path="businesses" element={<Businesses />} /><Route path="contact" element={<Contact />} />
    <Route path="admin" element={<Admin />} />
    <Route path="*" element={<NotFound />} />
  </Route></Routes></HashRouter></PrefsProvider>);
}
