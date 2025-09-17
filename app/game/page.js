"use client";
import React, { useState } from "react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
// Inline SVG icon components
const ShuffleIcon = (props) => (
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
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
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
// Mock data for demonstration
const mockPlayerDeck = [
  {
    id: "card-1",
    name: "Dark Magician",
    type: "Monster",
    atk: 2500,
    def: 2100,
    image:
      "https://images.unsplash.com/photo-1559480671-5c95a2e8ffb0?ixlib=rb-1.2.1&auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "card-2",
    name: "Blue-Eyes White Dragon",
    type: "Monster",
    atk: 3000,
    def: 2500,
    image:
      "https://images.unsplash.com/photo-1559480671-5c95a2e8ffb0?ixlib=rb-1.2.1&auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "card-3",
    name: "Monster Reborn",
    type: "Spell",
    image:
      "https://images.unsplash.com/photo-1559480671-5c95a2e8ffb0?ixlib=rb-1.2.1&auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "card-4",
    name: "Mirror Force",
    type: "Trap",
    image:
      "https://images.unsplash.com/photo-1559480671-5c95a2e8ffb0?ixlib=rb-1.2.1&auto=format&fit=crop&w=300&q=80",
  },
  {
    id: "card-5",
    name: "Kuriboh",
    type: "Monster",
    atk: 300,
    def: 200,
    image:
      "https://images.unsplash.com/photo-1559480671-5c95a2e8ffb0?ixlib=rb-1.2.1&auto=format&fit=crop&w=300&q=80",
  },
];
const Game = () => {
  const [playerHand, setPlayerHand] = useState(mockPlayerDeck.slice(0, 3));
  const [playerField, setPlayerField] = useState([]);
  const [lifePoints, setLifePoints] = useState(8000);
  const [opponentLifePoints, setOpponentLifePoints] = useState(8000);
  const [turnCount, setTurnCount] = useState(1);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  // Handle drag and drop
  const onDragEnd = (result) => {
    const { source, destination } = result;
    // Dropped outside a droppable area
    if (!destination) {
      return;
    }
    // Moving within the same list
    if (source.droppableId === destination.droppableId) {
      if (source.droppableId === "player-hand") {
        const newHand = [...playerHand];
        const [removed] = newHand.splice(source.index, 1);
        newHand.splice(destination.index, 0, removed);
        setPlayerHand(newHand);
      } else if (source.droppableId === "player-field") {
        const newField = [...playerField];
        const [removed] = newField.splice(source.index, 1);
        newField.splice(destination.index, 0, removed);
        setPlayerField(newField);
      }
    }
    // Moving from hand to field
    else if (
      source.droppableId === "player-hand" &&
      destination.droppableId === "player-field"
    ) {
      const newHand = [...playerHand];
      const [removed] = newHand.splice(source.index, 1);
      const newField = [...playerField];
      newField.splice(destination.index, 0, removed);
      setPlayerHand(newHand);
      setPlayerField(newField);
    }
    // Moving from field to hand
    else if (
      source.droppableId === "player-field" &&
      destination.droppableId === "player-hand"
    ) {
      const newField = [...playerField];
      const [removed] = newField.splice(source.index, 1);
      const newHand = [...playerHand];
      newHand.splice(destination.index, 0, removed);
      setPlayerField(newField);
      setPlayerHand(newHand);
    }
  };
  // Draw a card
  const drawCard = () => {
    if (playerHand.length < 5) {
      const randomIndex = Math.floor(Math.random() * mockPlayerDeck.length);
      const newCard = {
        ...mockPlayerDeck[randomIndex],
        id: `card-${Date.now()}`,
      };
      setPlayerHand([...playerHand, newCard]);
    }
  };
  // End turn
  const endTurn = () => {
    setIsPlayerTurn(!isPlayerTurn);
    setTurnCount(turnCount + 1);
    drawCard();
  };
  return (
    <div className="w-full min-h-screen flex flex-col bg-gray-950">
      <Navbar />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-yellow-500 mb-8">
            Yu-Gi-Oh! Duel Simulator
          </h1>
          {/* Game Board */}
          <div className="bg-gray-800 rounded-lg p-6 mb-8">
            <div className="flex justify-between mb-6">
              <div>
                <p className="text-gray-300">Turn: {turnCount}</p>
                <p className="text-gray-300">
                  {isPlayerTurn ? "Your turn" : "Opponent's turn"}
                </p>
              </div>
              <div className="flex space-x-6">
                <div className="text-center">
                  <p className="text-sm text-gray-400">Opponent</p>
                  <p className="text-xl font-bold text-red-500">
                    {opponentLifePoints} LP
                  </p>
                  <div className="flex mt-2">
                    <button
                      className="px-2 py-1 bg-gray-700 rounded-l-md hover:bg-gray-600"
                      onClick={() =>
                        setOpponentLifePoints(opponentLifePoints - 100)
                      }
                    >
                      <MinusIcon size={16} />
                    </button>
                    <button
                      className="px-2 py-1 bg-gray-700 rounded-r-md hover:bg-gray-600"
                      onClick={() =>
                        setOpponentLifePoints(opponentLifePoints + 100)
                      }
                    >
                      <PlusIcon size={16} />
                    </button>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-400">You</p>
                  <p className="text-xl font-bold text-blue-500">
                    {lifePoints} LP
                  </p>
                  <div className="flex mt-2">
                    <button
                      className="px-2 py-1 bg-gray-700 rounded-l-md hover:bg-gray-600"
                      onClick={() => setLifePoints(lifePoints - 100)}
                    >
                      <MinusIcon size={16} />
                    </button>
                    <button
                      className="px-2 py-1 bg-gray-700 rounded-r-md hover:bg-gray-600"
                      onClick={() => setLifePoints(lifePoints + 100)}
                    >
                      <PlusIcon size={16} />
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <button
                  className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-gray-800 mb-2"
                  onClick={drawCard}
                >
                  Draw Card
                </button>
                <button
                  className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-800 block"
                  onClick={endTurn}
                >
                  End Turn
                </button>
              </div>
            </div>
            {/* Opponent's Field */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-300 mb-2">
                Opponent's Field
              </h2>
              <div className="bg-gray-700 rounded-lg p-4 h-32 flex items-center justify-center border border-gray-600">
                <p className="text-gray-400">
                  Opponent's cards will appear here
                </p>
              </div>
            </div>
            {/* Player's Field */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-300 mb-2">
                Your Field
              </h2>
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="player-field" direction="horizontal">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="bg-gray-700 rounded-lg p-4 min-h-32 flex gap-4 border border-gray-600"
                    >
                      {playerField.map((card, index) => (
                        <Draggable
                          key={card.id}
                          draggableId={card.id}
                          index={index}
                        >
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className="bg-gray-800 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border border-gray-600"
                            >
                              <img
                                src={card.image}
                                alt={card.name}
                                className="w-full h-3/5 object-cover"
                              />
                              <div className="p-1">
                                <p className="text-xs text-white truncate">
                                  {card.name}
                                </p>
                                <p className="text-xs text-gray-400">
                                  {card.type}
                                </p>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {playerField.length === 0 && (
                        <div className="w-full flex items-center justify-center">
                          <p className="text-gray-400">
                            Drag cards here to play them
                          </p>
                        </div>
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            </div>
            {/* Player's Hand */}
            <div>
              <h2 className="text-lg font-medium text-gray-300 mb-2">
                Your Hand
              </h2>
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="player-hand" direction="horizontal">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="bg-gray-700 rounded-lg p-4 flex gap-4 overflow-x-auto border border-gray-600"
                    >
                      {playerHand.map((card, index) => (
                        <Draggable
                          key={card.id}
                          draggableId={card.id}
                          index={index}
                        >
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className="bg-gray-800 rounded-md w-24 h-36 flex-shrink-0 overflow-hidden border border-gray-600 hover:border-yellow-600 transition-transform hover:-translate-y-2"
                            >
                              <img
                                src={card.image}
                                alt={card.name}
                                className="w-full h-3/5 object-cover"
                              />
                              <div className="p-2">
                                <p className="text-xs text-white truncate">
                                  {card.name}
                                </p>
                                <p className="text-xs text-gray-400">
                                  {card.type}
                                </p>
                                {card.atk !== undefined && (
                                  <p className="text-xs text-gray-300">
                                    ATK: {card.atk} / DEF: {card.def}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            </div>
          </div>
          {/* Game Instructions */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-yellow-500 mb-4">
              How to Play
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-gray-300">
              <li>
                Draw cards from your deck by clicking the "Draw Card" button.
              </li>
              <li>Drag cards from your hand to the field to play them.</li>
              <li>Adjust life points using the + and - buttons.</li>
              <li>End your turn by clicking the "End Turn" button.</li>
              <li>
                The first player to reduce their opponent's Life Points to 0
                wins!
              </li>
            </ol>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};
export default Game;
