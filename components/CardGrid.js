export default function CardGrid({ cards, addToDeck }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-6">
      {cards.slice(0, 50).map((card) => (
        <div
          key={card.id}
          className="bg-white border rounded-lg shadow p-2 flex flex-col items-center"
        >
          <img
            src={card.card_images[0].image_url_small}
            alt={card.name}
            className="rounded mb-2"
          />
          <h3 className="text-sm font-semibold text-center text-black">
            {card.name}
          </h3>
          {addToDeck && (
            <button
              onClick={() => addToDeck(card)}
              className="mt-2 bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
            >
              Add to Deck
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
