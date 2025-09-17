import { useState } from "react";

export default function CatalogCard({ card }) {
  const [showDetails, setShowDetails] = useState(false);
  const isMonster = card.type && card.type.toLowerCase().includes("monster");

  return (
    <>
      <div
        className="bg-gray-800 border-2 border-yellow-600 rounded-lg shadow-md p-2 flex flex-col items-center cursor-pointer hover:scale-105 transition-transform min-h-[320px]"
        onClick={() => setShowDetails(true)}
      >
        <img
          src={card.card_images?.[0]?.image_url || "/images/background.png"}
          alt={card.name}
          className="rounded mb-2 w-full object-contain bg-black"
          style={{ maxHeight: "180px", minHeight: "120px" }}
        />
        <h3 className="text-lg font-bold text-yellow-400 text-center line-clamp-2 mb-1">
          {card.name}
        </h3>
        <p className="text-xs text-gray-300 text-center mb-1">{card.type}</p>
        {isMonster && (
          <div className="flex flex-wrap justify-center gap-1 mb-1">
            <span className="bg-yellow-700 text-white px-2 py-0.5 rounded text-xs">
              {card.attribute}
            </span>
            <span className="bg-yellow-700 text-white px-2 py-0.5 rounded text-xs">
              Lv: {card.level}
            </span>
            <span className="bg-yellow-700 text-white px-2 py-0.5 rounded text-xs">
              ATK: {card.atk}
            </span>
            <span className="bg-yellow-700 text-white px-2 py-0.5 rounded text-xs">
              DEF: {card.def}
            </span>
          </div>
        )}
      </div>

      {showDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70"
          onClick={() => setShowDetails(false)}
        >
          <div
            className="bg-gray-900 border-2 border-yellow-600 rounded-lg shadow-2xl p-4 sm:p-6 w-full max-w-xs sm:max-w-md md:max-w-lg relative flex flex-col items-start justify-start"
            style={{ height: "80vh", minHeight: "340px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-yellow-500 hover:text-yellow-300 text-xl font-bold"
              onClick={() => setShowDetails(false)}
            >
              &times;
            </button>
            <div className="flex flex-col items-start w-full h-full">
              <img
                src={
                  card.id
                    ? `https://images.ygoprodeck.com/images/cards_cropped/${card.id}.jpg`
                    : "/images/background.png"
                }
                alt={card.name}
                className="rounded mb-4 w-full object-contain bg-black"
                style={{ maxHeight: "28vh", minHeight: "140px" }}
                loading="lazy"
                fetchPriority="high"
              />
              <h2 className="text-2xl font-bold text-yellow-400 mb-2 w-full text-center">
                {card.name}
              </h2>
              <p className="text-sm text-gray-300 mb-2 w-full text-center">
                {card.type}
              </p>
              <hr className="w-full border-t border-yellow-700 mb-2 opacity-60" />
              {isMonster && (
                <div className="flex flex-wrap justify-center gap-2 mb-2">
                  <span className="bg-yellow-700 text-white px-2 py-1 rounded text-xs">
                    Attribute: {card.attribute}
                  </span>
                  <span className="bg-yellow-700 text-white px-2 py-1 rounded text-xs">
                    Level: {card.level}
                  </span>
                  <span className="bg-yellow-700 text-white px-2 py-1 rounded text-xs">
                    ATK: {card.atk}
                  </span>
                  <span className="bg-yellow-700 text-white px-2 py-1 rounded text-xs">
                    DEF: {card.def}
                  </span>
                </div>
              )}
              <p
                className="text-gray-200 text-sm whitespace-pre-line text-left overflow-y-auto flex-1 w-full"
                style={{ maxHeight: "28vh" }}
              >
                {card.desc}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
