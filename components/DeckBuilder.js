export default function DeckBuilder({ deck, removeFromDeck }) {
  return (
    <div className="mt-10">
      <h2 className="text-2xl font-bold mb-4">Your Deck ({deck.length}/40)</h2>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {deck.map((card, index) => (
          <div
            key={`${card.id}-${index}`}
            className="bg-gray-100 border rounded-lg p-2 text-center"
          >
            <img
              src={card.card_images[0].image_url_small}
              alt={card.name}
              className="rounded mb-1"
            />
            <p className="text-xs">{card.name}</p>
            <button
              onClick={() => removeFromDeck(card.id)}
              className="mt-1 bg-red-500 text-white text-xs px-2 py-1 rounded hover:bg-red-600"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
