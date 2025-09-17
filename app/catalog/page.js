"use client";

import { useState, useEffect } from "react";
import CatalogCard from "../../components/CatalogCard";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

// Simple SVG icons for search and filter
const SearchIcon = (props) => (
  <svg
    width={20}
    height={20}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    {...props}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const FilterIcon = (props) => (
  <svg
    width={20}
    height={20}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    {...props}
  >
    <line x1="22" y1="3" x2="2" y2="3" />
    <line x1="16" y1="7" x2="8" y2="7" />
    <line x1="22" y1="11" x2="2" y2="11" />
    <line x1="10" y1="15" x2="14" y2="15" />
    <line x1="22" y1="19" x2="2" y2="19" />
  </svg>
);

export default function Catalog() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ type: "", attribute: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const limit = 18;

  // Fetch all Yu-Gi-Oh cards once
  useEffect(() => {
    async function fetchCards() {
      setLoading(true);
      try {
        const res = await fetch(
          `https://db.ygoprodeck.com/api/v7/cardinfo.php`
        );
        const data = await res.json();
        setCards(data.data || []);
      } catch (err) {
        setCards([]);
      }
      setLoading(false);
    }
    fetchCards();
  }, []);

  // Dynamically get all unique attributes from monster cards
  const attributeOptions = Array.from(
    new Set(
      cards
        .filter((c) => c.type && c.type.includes("Monster") && c.attribute)
        .map((c) => c.attribute)
    )
  ).sort();

  // Filter cards by search and filters
  const filtered = cards.filter((card) => {
    const matchesSearch =
      card.name.toLowerCase().includes(search.toLowerCase()) ||
      (card.desc && card.desc.toLowerCase().includes(search.toLowerCase()));
    // For type, match 'Monster' if card.type includes 'Monster', else exact for Spell/Trap
    let matchesType = true;
    if (filters.type) {
      if (filters.type === "Monster") {
        matchesType = card.type && card.type.includes("Monster");
      } else {
        matchesType = card.type === filters.type;
      }
    }
    // Only filter by attribute for Monster cards, case-insensitive
    let matchesAttribute = true;
    if (
      (filters.type === "Monster" || filters.type === "") &&
      filters.attribute
    ) {
      matchesAttribute =
        card.attribute &&
        card.attribute.toLowerCase() === filters.attribute.toLowerCase();
    }
    return matchesSearch && matchesType && matchesAttribute;
  });

  // Pagination logic
  const totalPages = Math.ceil(filtered.length / limit);
  const paginated = filtered.slice(page * limit, page * limit + limit);

  // Reset to first page on new search
  useEffect(() => {
    setPage(0);
  }, [search]);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-yellow-500 mb-8">
          Card Catalog
        </h1>
        {/* Search and Filter Bar */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search cards..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-600 rounded-md bg-gray-800 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              className="inline-flex items-center px-4 py-2 border border-gray-600 rounded-md bg-gray-800 text-white hover:bg-gray-700"
              onClick={() => setShowFilters(!showFilters)}
            >
              <FilterIcon className="mr-2" />
              Filters
            </button>
          </div>
          {/* Filter Options */}
          {showFilters && (
            <div className="mt-4 p-4 bg-gray-800 rounded-md border border-gray-700">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Card Type
                  </label>
                  <select
                    className="block w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                    value={filters.type}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        type: e.target.value,
                        // Reset attribute filter if not Monster
                        attribute:
                          e.target.value === "Monster" ? filters.attribute : "",
                      })
                    }
                  >
                    <option value="">All Types</option>
                    <option value="Monster">Monster</option>
                    <option value="Spell Card">Spell</option>
                    <option value="Trap Card">Trap</option>
                  </select>
                </div>
                {/* Only show attribute filter if Monster is selected or not filtered */}
                {(filters.type === "Monster" || filters.type === "") && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Attribute
                    </label>
                    <select
                      className="block w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                      value={filters.attribute}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          attribute: e.target.value,
                        })
                      }
                    >
                      <option value="">All Attributes</option>
                      {attributeOptions.map((attr) => (
                        <option key={attr} value={attr}>
                          {attr.charAt(0).toUpperCase() +
                            attr.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex items-end">
                  <button
                    className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-gray-800"
                    onClick={() =>
                      setFilters({
                        type: "",
                        attribute: "",
                      })
                    }
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Results Count removed as requested */}
        {/* Card Grid */}
        {loading ? (
          <p className="text-center">Loading cards...</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-6">
            {paginated.map((card) => (
              <CatalogCard key={card.id} card={card} />
            ))}
          </div>
        )}
        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="flex justify-center mt-6 gap-4">
            <button
              onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
              disabled={page === 0}
              className="px-4 py-2 bg-gray-700 text-white rounded disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2">
              Page {page + 1} of {totalPages}
            </span>
            <button
              onClick={() =>
                setPage((prev) => Math.min(prev + 1, totalPages - 1))
              }
              disabled={page === totalPages - 1}
              className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
