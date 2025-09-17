"use client";

import { useEffect, useState } from "react";
// Fetch latest Yu-Gi-Oh cards for the Latest Card Releases section
function useLatestCards(count = 5) {
  const [latestCards, setLatestCards] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    async function fetchLatest() {
      setLoading(true);
      try {
        const res = await fetch(
          `https://db.ygoprodeck.com/api/v7/cardinfo.php?num=${count}&offset=0&sort=new`
        );
        const data = await res.json();
        setLatestCards(data.data ? data.data.slice(0, count) : []);
      } catch {
        setLatestCards([]);
      }
      setLoading(false);
    }
    fetchLatest();
  }, [count]);
  return { latestCards, loading };
}

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Link from "next/link";

// Inline SVG for right arrow
const ChevronRight = () => (
  <svg
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    className="ml-1 inline"
  >
    <path d="M9 18l6-6-6-6" />
  </svg>
);

export default function Home() {
  const { latestCards, loading: loadingLatest } = useLatestCards(5);
  return (
    <div className="w-full min-h-screen flex flex-col bg-gray-950">
      <Navbar />
      {/* Hero Section */}
      <div
        className="bg-cover bg-center h-96 flex items-center justify-center"
        style={{
          backgroundImage: "url('/images/moving-cards.gif')",
          backgroundBlendMode: "overlay",
          backgroundColor: "rgba(0, 0, 0, 0.7)",
        }}
      >
        <div className="text-center px-4">
          <h1 className="text-5xl font-bold text-yellow-500 mb-4">YU-GI-OH!</h1>
          <p className="text-xl text-white mb-6">
            Enter the world of dueling monsters
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/catalog"
              className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
            >
              Browse Cards
            </Link>
            <Link
              href="/game"
              className="bg-gray-700 hover:bg-gray-800 text-white font-bold py-2 px-6 rounded-lg border border-yellow-600 transition-colors"
            >
              Play Game
            </Link>
          </div>
        </div>
      </div>
      {/* Features Section */}
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 hover:border-yellow-600 transition-colors">
            <h2 className="text-2xl font-bold text-yellow-500 mb-4">
              Card Catalog
            </h2>
            <p className="text-gray-300 mb-4">
              Explore thousands of Yu-Gi-Oh! cards from all generations and
              sets.
            </p>
            <Link
              href="/catalog"
              className="inline-flex items-center text-yellow-500 hover:text-yellow-400"
            >
              Browse cards <ChevronRight />
            </Link>
          </div>
          <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 hover:border-yellow-600 transition-colors">
            <h2 className="text-2xl font-bold text-yellow-500 mb-4">
              Duel Simulator
            </h2>
            <p className="text-gray-300 mb-4">
              Test your skills in our online duel simulator and challenge other
              duelists.
            </p>
            <Link
              href="/game"
              className="inline-flex items-center text-yellow-500 hover:text-yellow-400"
            >
              Start dueling <ChevronRight />
            </Link>
          </div>
          <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 hover:border-yellow-600 transition-colors">
            <h2 className="text-2xl font-bold text-yellow-500 mb-4">
              Deck Builder
            </h2>
            <p className="text-gray-300 mb-4">
              Create and save your custom decks to use in duels or share with
              friends.
            </p>
            <Link
              href="/deckbuilder"
              className="inline-flex items-center text-yellow-500 hover:text-yellow-400"
            >
              Build a deck <ChevronRight />
            </Link>
          </div>
        </div>
      </div>
      {/* Latest Cards Section */}
      <div className="bg-gray-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-yellow-500 mb-8 text-center">
            Latest Card Releases
          </h2>
          {loadingLatest ? (
            <div className="text-center text-white">
              Loading latest cards...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {latestCards.map((card) => (
                <div
                  key={card.id}
                  className="bg-gray-900 rounded-lg overflow-hidden border border-gray-700 hover:border-yellow-600 transition-transform hover:-translate-y-1"
                >
                  <img
                    src={
                      card.card_images?.[0]?.image_url_small ||
                      "/images/background.png"
                    }
                    alt={card.name}
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-3">
                    <h3 className="text-sm font-medium text-white truncate">
                      {card.name}
                    </h3>
                    <p className="text-xs text-gray-400 truncate">
                      {card.type || card.race || "Yu-Gi-Oh! Card"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="text-center mt-8">
            <Link
              href="/catalog"
              className="inline-flex items-center text-yellow-500 hover:text-yellow-400"
            >
              View all cards <ChevronRight />
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
