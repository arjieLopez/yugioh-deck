"use client";
const Footer = () => {
  return (
    <footer className="bg-gray-900 border-t border-yellow-600">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between">
          <div className="text-center md:text-left">
            <p className="text-sm text-gray-400">
              &copy; {new Date().getFullYear()} Yu-Gi-Oh! Fan Site. All rights
              reserved.
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <p className="text-sm text-gray-400">
              Yu-Gi-Oh! and all related properties are trademarks of Konami.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
