"use client";
import { useState, useEffect } from "react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
// Inline SVG icon components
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
const PlusIcon = (props) => (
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
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const MinusIcon = (props) => (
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
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const SaveIcon = (props) => (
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
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
);
const TrashIcon = (props) => (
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
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

// Banlist lookup (name -> status)
function getCardLimit(card, banlistLookup) {
  const ban = banlistLookup[card.name];
  if (ban === "Banned") return 0;
  if (ban === "Limited") return 1;
  if (ban === "Semi-Limited") return 2;
  return 3;
}

export default function DeckBuilderPage() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banlist, setBanlist] = useState([]);
  const [banlistLookup, setBanlistLookup] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({ type: "", attribute: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [deck, setDeck] = useState([]);
  const [deckName, setDeckName] = useState("New Deck");
  const [deckDescription, setDeckDescription] = useState("");
  const [showSavedDecks, setShowSavedDecks] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedCard, setSelectedCard] = useState(null);
  const limit = 18;

  useEffect(() => {
    const savedDeck = JSON.parse(localStorage.getItem("deck")) || [];
    setDeck(savedDeck);
  }, []);

  // Fetch all cards and banlist cards
  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [allRes, banRes] = await Promise.all([
          fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php`),
          fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?banlist=tcg`),
        ]);
        const allData = await allRes.json();
        const banData = await banRes.json();
        setCards(allData.data || []);
        setBanlist(banData.data || []);
        // Build banlist lookup
        const lookup = {};
        (banData.data || []).forEach((card) => {
          const status = card.banlist_info?.ban_tcg;
          if (status) lookup[card.name] = status;
        });
        setBanlistLookup(lookup);
      } catch (err) {
        setCards([]);
        setBanlist([]);
        setBanlistLookup({});
      }

      setLoading(false);
    }
    fetchAll();
  }, []);

  useEffect(() => {
    localStorage.setItem("deck", JSON.stringify(deck));
  }, [deck]);

  // Attribute options from loaded cards
  const attributeOptions = Array.from(
    new Set(
      cards
        .filter((c) => c.type && c.type.includes("Monster") && c.attribute)
        .map((c) => c.attribute)
    )
  ).sort();

  // Filter available cards based on search term and filters
  const filteredCards = cards.filter((card) => {
    const matchesSearch =
      card.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (card.desc && card.desc.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType =
      filters.type === "" ||
      (filters.type === "Monster"
        ? card.type && card.type.includes("Monster")
        : card.type === filters.type);
    const matchesAttribute =
      filters.attribute === "" ||
      (card.attribute &&
        card.attribute.toUpperCase() === filters.attribute.toUpperCase());
    return matchesSearch && matchesType && matchesAttribute;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredCards.length / limit);
  const paginated = filteredCards.slice(page * limit, page * limit + limit);

  useEffect(() => {
    setPage(0);
  }, [searchTerm, filters.type, filters.attribute]);

  // Add card to deck
  const addToDeck = (card) => {
    if (deck.length >= 40) {
      alert("Deck limit reached (40 cards).");
      return;
    }
    // Debug: log card and banlist_info
    console.log("Adding card:", card.name, card.banlist_info);
    const cardLimit = getCardLimit(card, banlistLookup);
    // Enforce banlist: if forbidden, block immediately
    if (cardLimit === 0) {
      alert(`'${card.name}' is Forbidden and cannot be added.`);
      return;
    }
    const count = deck.filter((c) => c.name === card.name).length;
    if (count >= cardLimit) {
      alert(
        `You can only have ${cardLimit} copy/copies of '${card.name}' in your deck.`
      );
      return;
    }
    setDeck([...deck, card]);
  };

  // Remove only one copy of the card (by id, not all)
  const removeFromDeck = (id) => {
    const idx = deck.findIndex((card) => card.id === id);
    if (idx !== -1) {
      setDeck(deck.slice(0, idx).concat(deck.slice(idx + 1)));
    }
  };

  // Deck stats
  const deckStats = {
    totalCards: deck.length,
    monsters: deck.filter((card) => card.type && card.type.includes("Monster"))
      .length,
    spells: deck.filter((card) => card.type === "Spell Card").length,
    traps: deck.filter((card) => card.type === "Trap Card").length,
  };

  // Clear deck
  const clearDeck = () => {
    if (window.confirm("Are you sure you want to clear your deck?")) {
      setDeck([]);
    }
  };

  return (
    <>
      <Navbar />
      <main className="bg-gray-950 min-h-screen">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-yellow-500 mb-2">
            Deck Builder
          </h1>
          <p className="text-gray-400 mb-8">
            Create and customize your Yu-Gi-Oh! decks
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Card Browser */}
            <div className="lg:col-span-2">
              <div className="bg-gray-800 rounded-lg p-6 mb-6">
                <h2 className="text-xl font-semibold text-white mb-4">
                  Card Browser
                </h2>
                {/* Search and Filter */}
                <div className="mb-6">
                  <div className="flex flex-col sm:flex-row gap-4 mb-4">
                    <div className="relative flex-grow">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <SearchIcon size={20} className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        placeholder="Search cards..."
                        className="block w-full pl-10 pr-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <button
                      className="inline-flex items-center px-4 py-2 border border-gray-600 rounded-md bg-gray-700 text-white hover:bg-gray-600"
                      onClick={() => setShowFilters(!showFilters)}
                    >
                      <FilterIcon size={20} className="mr-2" />
                      Filters
                    </button>
                  </div>
                  {/* Filter Options */}
                  {showFilters && (
                    <div className="p-4 bg-gray-700 rounded-md border border-gray-600 mb-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Card Type
                          </label>
                          <select
                            className="block w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                            value={filters.type}
                            onChange={(e) =>
                              setFilters({ ...filters, type: e.target.value })
                            }
                          >
                            <option value="">All Types</option>
                            <option value="Monster">Monster</option>
                            <option value="Spell Card">Spell</option>
                            <option value="Trap Card">Trap</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-1">
                            Attribute
                          </label>
                          <select
                            className="block w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-600 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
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
                                {attr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-gray-800"
                          onClick={() =>
                            setFilters({ type: "", attribute: "" })
                          }
                        >
                          Reset Filters
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                {/* Card Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {paginated.map((card) => (
                    <div key={card.id} className="relative">
                      <div
                        className="bg-gray-700 rounded-lg overflow-hidden border border-gray-600 hover:border-yellow-500 cursor-pointer"
                        onClick={() =>
                          setSelectedCard(
                            selectedCard === card.id ? null : card.id
                          )
                        }
                      >
                        <div className="h-32 overflow-hidden">
                          <img
                            src={
                              card.card_images?.[0]?.image_url_small ||
                              card.card_images?.[0]?.image_url ||
                              "/images/background.png"
                            }
                            alt={card.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-3">
                          <h3 className="text-sm font-medium text-white truncate">
                            {card.name}
                          </h3>
                          <p className="text-xs text-gray-400">{card.type}</p>
                        </div>
                      </div>
                      <button
                        className="absolute top-2 right-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-full p-1"
                        onClick={() => addToDeck(card)}
                      >
                        <PlusIcon size={16} />
                      </button>
                      {/* Card Details Popup */}
                      {selectedCard === card.id && (
                        <div className="absolute z-10 top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-600 rounded-lg p-4 shadow-lg">
                          <h4 className="font-semibold text-white mb-1">
                            {card.name}
                          </h4>
                          <p className="text-sm text-gray-300 mb-2">
                            {card.type}
                          </p>
                          {card.level && (
                            <p className="text-sm text-gray-300 mb-1">
                              Level: {card.level}
                            </p>
                          )}
                          {card.attribute && (
                            <p className="text-sm text-gray-300 mb-1">
                              Attribute: {card.attribute}
                            </p>
                          )}
                          {card.type &&
                            card.type.includes("Monster") &&
                            card.atk !== null && (
                              <p className="text-sm text-gray-300 mb-1">
                                ATK: {card.atk} / DEF: {card.def}
                              </p>
                            )}
                          <p className="text-sm text-gray-300 mt-2">
                            {card.desc}
                          </p>
                          <button
                            className="mt-3 w-full px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded-md flex items-center justify-center"
                            onClick={() => addToDeck(card)}
                          >
                            <PlusIcon size={16} className="mr-1" /> Add to Deck
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {paginated.length === 0 && (
                    <div className="col-span-full text-center py-12">
                      <p className="text-gray-400 text-lg">
                        No cards found matching your search criteria.
                      </p>
                    </div>
                  )}
                </div>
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
              </div>
            </div>
            {/* Right Column - Deck Editor */}
            <div>
              <div className="bg-gray-800 rounded-lg p-6 mb-6 sticky top-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-white">
                    Your Deck
                  </h2>
                  <div className="flex space-x-2">
                    <button
                      className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-md"
                      onClick={clearDeck}
                    >
                      <TrashIcon size={18} />
                    </button>
                  </div>
                </div>
                {/* Deck Info */}
                <div className="mb-4">
                  <input
                    type="text"
                    placeholder="Deck Name"
                    className="block w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 mb-2"
                    value={deckName}
                    onChange={(e) => setDeckName(e.target.value)}
                  />
                  <textarea
                    placeholder="Deck Description"
                    className="block w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 resize-none"
                    rows={2}
                    value={deckDescription}
                    onChange={(e) => setDeckDescription(e.target.value)}
                  />
                </div>
                {/* Deck Stats */}
                <div className="grid grid-cols-4 gap-2 mb-4">
                  <div className="bg-gray-700 p-2 rounded-md text-center">
                    <p className="text-xs text-gray-400">Total</p>
                    <p className="text-lg font-bold text-white">
                      {deckStats.totalCards}
                    </p>
                  </div>
                  <div className="bg-gray-700 p-2 rounded-md text-center">
                    <p className="text-xs text-gray-400">Monsters</p>
                    <p className="text-lg font-bold text-red-400">
                      {deckStats.monsters}
                    </p>
                  </div>
                  <div className="bg-gray-700 p-2 rounded-md text-center">
                    <p className="text-xs text-gray-400">Spells</p>
                    <p className="text-lg font-bold text-green-400">
                      {deckStats.spells}
                    </p>
                  </div>
                  <div className="bg-gray-700 p-2 rounded-md text-center">
                    <p className="text-xs text-gray-400">Traps</p>
                    <p className="text-lg font-bold text-purple-400">
                      {deckStats.traps}
                    </p>
                  </div>
                </div>
                {/* Current Deck Cards */}
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-white mb-2">
                    Cards in Deck ({deck.length})
                  </h3>
                  <div className="border border-gray-600 rounded-md p-2 bg-gray-700 max-h-96 overflow-y-auto">
                    {deck.length > 0 ? (
                      <div className="space-y-2">
                        {deck.map((card, index) => (
                          <div
                            key={`${card.id}-${index}`}
                            className="flex items-center justify-between bg-gray-800 p-2 rounded"
                          >
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-gray-600 rounded overflow-hidden mr-2">
                                <img
                                  src={
                                    card.card_images?.[0]?.image_url_small ||
                                    card.card_images?.[0]?.image_url ||
                                    "/images/background.png"
                                  }
                                  alt={card.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="text-sm text-white">
                                  {card.name}
                                </p>
                                <p className="text-xs text-gray-400">
                                  {card.type}
                                </p>
                              </div>
                            </div>
                            <button
                              className="text-gray-400 hover:text-red-400"
                              onClick={() => removeFromDeck(card.id)}
                            >
                              <MinusIcon size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-400">
                          Your deck is empty. Add cards from the browser.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                {/* Save Button */}
                <button
                  className="w-full px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-md flex items-center justify-center"
                  onClick={() =>
                    alert("Deck saved! (implement save logic as needed)")
                  }
                >
                  <SaveIcon size={18} className="mr-2" /> Save Deck
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
