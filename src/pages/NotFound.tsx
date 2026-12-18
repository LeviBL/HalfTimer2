import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import Footer from "@/components/Footer";

const NotFound = () => (
  <div className="min-h-screen flex flex-col bg-gray-100">
    <SEO title="Page Not Found" description="This page could not be found. Return to The Halftimer or browse the Journal." noIndex />
    <main className="flex flex-1 flex-col items-center justify-center p-8 text-center">
      <h1 className="text-4xl font-bold mb-4">404: Page not found</h1>
      <p className="text-xl text-gray-600 mb-4">This page doesn’t exist or has moved.</p>
      <div className="flex gap-4 text-blue-600 underline">
        <Link to="/">Return to Home</Link>
        <Link to="/blog">Browse the Journal</Link>
      </div>
    </main>
    <Footer />
  </div>
);

export default NotFound;
