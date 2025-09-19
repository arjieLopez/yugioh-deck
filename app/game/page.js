"use client";
// Helper to fetch TCG card image by name
async function fetchTCGCardImage(name) {
  try {
    const res = await fetch(
      `https://db.ygoprodeck.com/api/v7/cardinfo.php?name=${encodeURIComponent(
        name
      )}&banlist=tcg`
    );
    const data = await res.json();
    if (data.data && data.data.length > 0) {
      return (
        data.data[0].card_images?.[0]?.image_url_small ||
        data.data[0].card_images?.[0]?.image_url
      );
    }
  } catch {}
  return null;
}
import React, { useState, useEffect } from "react";
// Fetch TCG images for all cards in hand
function useTCGHandImages(playerHand) {
  const [tcgImages, setTcgImages] = useState({});
  useEffect(() => {
    let ignore = false;
    async function fetchAll() {
      const newImages = {};
      await Promise.all(
        playerHand.map(async (card, idx) => {
          const img = await fetchTCGCardImage(card.name);
          newImages[idx] = img;
        })
      );
      if (!ignore) setTcgImages(newImages);
    }
    fetchAll();
    return () => {
      ignore = true;
    };
  }, [playerHand]);
  return tcgImages;
}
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
// Utility to shuffle an array
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const Game = () => {
  // Reset attack and position change status for all monsters
  const resetAttackStatus = () => {
    setHasAttacked([]);
    setPlayerMonsterStates(
      playerMonsterStates.map((state) => ({
        ...state,
        hasAttacked: false,
        hasChangedPosition: false,
      }))
    );
    setOpponentMonsterStates(
      opponentMonsterStates.map((state) => ({
        ...state,
        hasAttacked: false,
        hasChangedPosition: false,
      }))
    );
  };
  // Opponent AI battle logic
  const executeOpponentBattle = async () => {
    if (opponentMonsters.length > 0) {
      // Find a monster that hasn't attacked yet
      const availableAttackers = opponentMonsters.filter(
        (_, index) => !opponentMonsterStates[index]?.hasAttacked
      );
      if (availableAttackers.length > 0) {
        const attackerIndex = opponentMonsters.findIndex(
          (monster) => monster === availableAttackers[0]
        );
        // Decide target - prefer direct attack if possible
        if (playerMonsters.length === 0) {
          // Direct attack
          const damage = opponentMonsters[attackerIndex].atk || 1000;
          setLifePoints((prev) => Math.max(0, prev - damage));
          setBattleLog([
            ...battleLog,
            `Opponent's ${opponentMonsters[attackerIndex].name} directly attacks for ${damage} damage!`,
          ]);
        } else {
          // Attack player's monster - simple AI: attack first available target
          const targetIndex = 0;
          resolveAIBattle(attackerIndex, targetIndex);
        }
        // Mark as attacked
        const newStates = [...opponentMonsterStates];
        newStates[attackerIndex] = {
          ...newStates[attackerIndex],
          hasAttacked: true,
        };
        setOpponentMonsterStates(newStates);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  };

  // AI battle resolution
  const resolveAIBattle = (attackerIndex, defenderIndex) => {
    const attacker = opponentMonsters[attackerIndex];
    const defender = playerMonsters[defenderIndex];
    const defenderState = playerMonsterStates[defenderIndex];
    const attackerATK = attacker.atk || 0;
    const defenderATK = defender.atk || 0;
    const defenderDEF = defender.def || 0;
    let newBattleLog = [...battleLog];
    let newOpponentMonsters = [...opponentMonsters];
    let newPlayerMonsters = [...playerMonsters];
    let newOpponentMonsterStates = [...opponentMonsterStates];
    let newPlayerMonsterStates = [...playerMonsterStates];
    if (defenderState.position === "attack") {
      // Attack vs Attack
      if (attackerATK > defenderATK) {
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        const damage = attackerATK - defenderATK;
        setLifePoints((prev) => Math.max(0, prev - damage));
        newBattleLog.push(
          `Opponent's ${attacker.name} destroys your ${defender.name} and deals ${damage} damage!`
        );
      } else if (defenderATK > attackerATK) {
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== attackerIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== attackerIndex
        );
        const damage = defenderATK - attackerATK;
        setOpponentLifePoints((prev) => Math.max(0, prev - damage));
        newBattleLog.push(
          `Your ${defender.name} destroys opponent's ${attacker.name} and they take ${damage} damage!`
        );
      } else {
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== attackerIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== attackerIndex
        );
        newBattleLog.push(
          `${attacker.name} and ${defender.name} destroy each other!`
        );
      }
    } else {
      // Attack vs Defense
      if (attackerATK > defenderDEF) {
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        newBattleLog.push(
          `Opponent's ${attacker.name} destroys your ${defender.name} in defense position!`
        );
      } else if (attackerATK < defenderDEF) {
        const damage = defenderDEF - attackerATK;
        setOpponentLifePoints((prev) => Math.max(0, prev - damage));
        newBattleLog.push(
          `Opponent's ${attacker.name} fails to destroy your ${defender.name}! They take ${damage} damage!`
        );
      } else {
        newBattleLog.push(
          `Opponent's ${attacker.name} battles your ${defender.name} with no result!`
        );
      }
    }
    setOpponentMonsters(newOpponentMonsters);
    setPlayerMonsters(newPlayerMonsters);
    setOpponentMonsterStates(newOpponentMonsterStates);
    setPlayerMonsterStates(newPlayerMonsterStates);
    setBattleLog(newBattleLog);
  };
  // Change monster position (attack/defense)
  const changeMonsterPosition = (monsterIndex) => {
    if (phase !== "Main Phase" || turnPlayer !== "player") {
      alert("You can only change positions during your Main Phase.");
      return;
    }

    const newStates = [...playerMonsterStates];
    if (newStates[monsterIndex].hasChangedPosition) {
      alert("This monster has already changed position this turn.");
      return;
    }
    newStates[monsterIndex] = {
      ...newStates[monsterIndex],
      position:
        newStates[monsterIndex].position === "attack" ? "defense" : "attack",
      hasChangedPosition: true,
    };
    setPlayerMonsterStates(newStates);
    setBattleLog([
      ...battleLog,
      `Changed ${playerMonsters[monsterIndex].name} to ${newStates[monsterIndex].position} position`,
    ]);
  };
  // Battle phase functions
  // Monster state tracking
  const [playerMonsterStates, setPlayerMonsterStates] = useState([]);
  const [opponentMonsterStates, setOpponentMonsterStates] = useState([]);
  const [hasAttacked, setHasAttacked] = useState([]);
  const handleSelectAttacker = (monsterIndex) => {
    if (phase !== "Battle Phase" || turnPlayer !== "player") return;
    setSelectedAttacker(monsterIndex);
    setBattlePhaseState("attacking");
    setBattleLog([
      ...battleLog,
      `Selected ${playerMonsters[monsterIndex].name} as attacker`,
    ]);
  };

  const handleSelectTarget = (targetIndex, isDirectAttack = false) => {
    if (
      phase !== "Battle Phase" ||
      turnPlayer !== "player" ||
      selectedAttacker === null
    )
      return;
    if (isDirectAttack && opponentMonsters.length === 0) {
      // Direct attack
      const attacker = playerMonsters[selectedAttacker];
      const damage = attacker.atk || 1000; // Use actual ATK or default to 1000
      setOpponentLifePoints((prev) => Math.max(0, prev - damage));
      setBattleLog([
        ...battleLog,
        `${attacker.name} directly attacks for ${damage} damage!`,
      ]);
    } else if (!isDirectAttack) {
      // Attack opponent's monster
      setSelectedTarget(targetIndex);
      resolveBattle(selectedAttacker, targetIndex);
    }
    setSelectedAttacker(null);
    setBattlePhaseState("selecting");
  };

  const resolveBattle = (attackerIndex, defenderIndex) => {
    const attacker = playerMonsters[attackerIndex];
    const defender = opponentMonsters[defenderIndex];
    const defenderState = opponentMonsterStates[defenderIndex];
    const attackerATK = attacker.atk || 0;
    const defenderATK = defender.atk || 0;
    const defenderDEF = defender.def || 0;

    let newBattleLog = [...battleLog];
    let newOpponentMonsters = [...opponentMonsters];
    let newPlayerMonsters = [...playerMonsters];
    let newOpponentMonsterStates = [...opponentMonsterStates];
    let newPlayerMonsterStates = [...playerMonsterStates];
    let damage = 0;

    if (defenderState.position === "attack") {
      // Attack vs Attack
      if (attackerATK > defenderATK) {
        // Attacker wins
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        damage = attackerATK - defenderATK;
        setOpponentLifePoints((prev) => Math.max(0, prev - damage));
        newBattleLog.push(
          `${attacker.name} destroys ${defender.name} and deals ${damage} damage!`
        );
      } else if (defenderATK > attackerATK) {
        // Defender wins
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== attackerIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== attackerIndex
        );
        damage = defenderATK - attackerATK;
        setLifePoints((prev) => Math.max(0, prev - damage));
        newBattleLog.push(
          `${defender.name} destroys ${attacker.name} and you take ${damage} damage!`
        );
      } else {
        // Both destroyed
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== attackerIndex
        );
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== attackerIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        newBattleLog.push(
          `${attacker.name} and ${defender.name} destroy each other!`
        );
      }
    } else {
      // Attack vs Defense
      if (attackerATK > defenderDEF) {
        // Defender destroyed, no damage
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        newBattleLog.push(
          `${attacker.name} destroys ${defender.name} in defense position!`
        );
      } else if (attackerATK < defenderDEF) {
        // Attacker takes damage
        damage = defenderDEF - attackerATK;
        setLifePoints((prev) => Math.max(0, prev - damage));
        newBattleLog.push(
          `${attacker.name} fails to destroy ${defender.name}! You take ${damage} damage!`
        );
      } else {
        // No effect
        newBattleLog.push(
          `${attacker.name} battles ${defender.name} with no result!`
        );
      }
    }

    // Update states
    setOpponentMonsters(newOpponentMonsters);
    setPlayerMonsters(newPlayerMonsters);
    setOpponentMonsterStates(newOpponentMonsterStates);
    setPlayerMonsterStates(newPlayerMonsterStates);
    setBattleLog(newBattleLog);
    // Mark attacker as having attacked
    const newHasAttacked = [...hasAttacked];
    newHasAttacked[attackerIndex] = true;
    setHasAttacked(newHasAttacked);
  };

  const resetBattlePhase = () => {
    setSelectedAttacker(null);
    setSelectedTarget(null);
    setBattlePhaseState("selecting");
  };
  // Battle phase state
  const [battlePhaseState, setBattlePhaseState] = useState("selecting"); // "selecting", "attacking", "complete"
  const [selectedAttacker, setSelectedAttacker] = useState(null);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [battleLog, setBattleLog] = useState([]);
  const [savedDecks, setSavedDecks] = useState([]);
  const [selectedDeckName, setSelectedDeckName] = useState("");
  const [playerDeck, setPlayerDeck] = useState([]); // The draw pile
  const [playerHand, setPlayerHand] = useState([]);
  // Separate monster and spell/trap zones for player
  const [playerMonsters, setPlayerMonsters] = useState([]); // max 5
  const [playerSpells, setPlayerSpells] = useState([]); // max 5
  // Opponent state
  const [opponentDeck, setOpponentDeck] = useState([]);
  const [opponentHand, setOpponentHand] = useState([]);
  const [opponentMonsters, setOpponentMonsters] = useState([]); // max 5
  const [opponentSpells, setOpponentSpells] = useState([]); // max 5
  const [lifePoints, setLifePoints] = useState(8000); // Player life points
  const [opponentLifePoints, setOpponentLifePoints] = useState(8000); // Opponent life points
  const [turnCount, setTurnCount] = useState(1); // Turn counter
  // New state for turn and phase
  const [turnPlayer, setTurnPlayer] = useState("player"); // "player" or "opponent"
  // Phase state machine: "Draw Phase", "Main Phase", "Battle Phase", "End Phase"
  const [phase, setPhase] = useState("Draw Phase");
  // Track normal summon usage
  const [normalSummonUsed, setNormalSummonUsed] = useState(false);
  // Phase logic
  function startDrawPhase() {
    if (turnPlayer === "player") {
      if (playerDeck.length === 0) {
        alert("You lose! No cards left to draw.");
        return;
      }
      const [drawn, ...rest] = playerDeck;
      setPlayerHand([...playerHand, drawn]);
      setPlayerDeck(rest);
      setPhase("Main Phase");
      setNormalSummonUsed(false); // Reset summon flag at start of turn
    } else {
      executeOpponentTurn();
    }
  }

  function handleEndPhase() {
    if (turnPlayer === "player" && playerHand.length > 6) {
      setPlayerHand(playerHand.slice(0, 6));
    } else if (turnPlayer === "opponent" && opponentHand.length > 6) {
      setOpponentHand(opponentHand.slice(0, 6));
    }
  }

  function nextPhase() {
    if (phase === "Draw Phase") {
      resetAttackStatus(); // Reset attack status at start of turn
      startDrawPhase();
    } else if (phase === "Main Phase") {
      setPhase("Battle Phase");
      resetBattlePhase();
    } else if (phase === "Battle Phase") {
      setPhase("End Phase");
      resetBattlePhase();
      setBattleLog([]);
    } else if (phase === "End Phase") {
      handleEndPhase();
      setTurnPlayer(turnPlayer === "player" ? "opponent" : "player");
      setPhase("Draw Phase");
    }
  }

  // Add this state to track if opponent is currently taking their turn
  const [isOpponentThinking, setIsOpponentThinking] = useState(false);

  // Modified opponent AI logic
  const executeOpponentTurn = async () => {
    // Prevent multiple simultaneous executions
    if (isOpponentThinking) return;
    setIsOpponentThinking(true);
    try {
      // Draw Phase
      if (phase === "Draw Phase") {
        if (opponentDeck.length === 0) {
          alert("Opponent loses! No cards left to draw.");
          return;
        }
        const [drawn, ...rest] = opponentDeck;
        setOpponentHand([...opponentHand, drawn]);
        setOpponentDeck(rest);
        setNormalSummonUsed(false);
        // Add a visible delay before moving to Main Phase
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setPhase("Main Phase");
        return;
      }

      // Main Phase
      if (phase === "Main Phase") {
        // Opponent AI logic for Main Phase
        if (
          !normalSummonUsed &&
          opponentHand.length > 0 &&
          opponentMonsters.length < 5
        ) {
          // Find all monster cards in hand
          const monsterCards = opponentHand.filter(
            (card) => card.type && card.type.includes("Monster")
          );
          if (monsterCards.length > 0) {
            // Select a random monster to summon
            const randomIndex = Math.floor(Math.random() * monsterCards.length);
            const monsterToSummon = monsterCards[randomIndex];
            setOpponentHand(
              opponentHand.filter((card) => card.id !== monsterToSummon.id)
            );
            setOpponentMonsters([...opponentMonsters, monsterToSummon]);
            setNormalSummonUsed(true);
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }
        }

        // Also consider playing spell/trap cards (optional)
        if (opponentHand.length > 0 && opponentSpells.length < 5) {
          const spellCards = opponentHand.filter(
            (card) =>
              card.type &&
              (card.type.includes("Spell") || card.type.includes("Trap"))
          );
          if (spellCards.length > 0) {
            // 50% chance to play a spell/trap card
            if (Math.random() > 0.5) {
              const randomIndex = Math.floor(Math.random() * spellCards.length);
              const spellToPlay = spellCards[randomIndex];
              setOpponentHand(
                opponentHand.filter((card) => card.id !== spellToPlay.id)
              );
              setOpponentSpells([...opponentSpells, spellToPlay]);
              await new Promise((resolve) => setTimeout(resolve, 1000));
            }
          }
        }

        // Move to Battle Phase after Main Phase actions
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setPhase("Battle Phase");
        return;
      }

      // Battle Phase
      if (phase === "Battle Phase") {
        await executeOpponentBattle();
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setPhase("End Phase");
        return;
      }

      // End Phase
      if (phase === "End Phase") {
        if (opponentHand.length > 6) {
          setOpponentHand(opponentHand.slice(0, 6));
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setTurnPlayer("player");
        setPhase("Draw Phase");
        return;
      }
    } finally {
      setIsOpponentThinking(false);
    }
  };
  const [showDeckSelect, setShowDeckSelect] = useState(true); // Show deck selection
  const tcgImages = useTCGHandImages(playerHand);
  // Automatically execute opponent turn when it's their turn
  useEffect(() => {
    if (turnPlayer === "opponent" && !showDeckSelect && !isOpponentThinking) {
      executeOpponentTurn();
    }
  }, [turnPlayer, phase, showDeckSelect, isOpponentThinking]);
  // Load saved decks from localStorage on mount
  useEffect(() => {
    const decks = JSON.parse(localStorage.getItem("savedDecks")) || [];
    setSavedDecks(decks);
  }, []);

  // When a deck is selected, shuffle and set as draw pile, draw initial hand
  useEffect(() => {
    if (!selectedDeckName) return;
    const found = savedDecks.find((d) => d.name === selectedDeckName);
    if (found) {
      // Convert deck cards to game format (add image fallback and ATK/DEF)
      const deckCards = found.cards.map((card, idx) => ({
        ...card,
        id: card.id ? String(card.id) + "-" + idx : "card-" + idx,
        image:
          card.card_images?.[0]?.image_url_small ||
          card.card_images?.[0]?.image_url ||
          "/images/background.png",
        atk: card.atk || 0,
        def: card.def || 0,
      }));
      const shuffled = shuffleArray(deckCards);
      // Reset monster states
      setPlayerMonsterStates([]);
      setOpponentMonsterStates([]);
      setHasAttacked([]);
      // ... rest of your initialization code ...
      setPlayerDeck(shuffled.slice(5)); // remaining cards after opening hand
      setPlayerHand(shuffled.slice(0, 5));
      setPlayerMonsters([]);
      setOpponentDeck(shuffled.slice(5)); // Opponent's deck
      setOpponentHand(shuffled.slice(0, 5)); // Opponent's hand
      setOpponentMonsters([]); // Opponent's field
      setLifePoints(8000); // Player life points
      setOpponentLifePoints(8000); // Opponent life points
      setTurnCount(1); // Turn counter
      setTurnPlayer("player"); // Start with player turn
      setPhase("Draw Phase"); // Start at draw phase
      setShowDeckSelect(false); // Hide deck selection
    }
  }, [selectedDeckName, savedDecks]);
  // Handle drag and drop
  const onDragEnd = (result) => {
    const { source, destination } = result;
    if (!destination) return;

    // Moving within the same list
    if (source.droppableId === destination.droppableId) {
      // Hand
      if (source.droppableId === "player-hand") {
        const newHand = [...playerHand];
        const [removed] = newHand.splice(source.index, 1);
        newHand.splice(destination.index, 0, removed);
        setPlayerHand(newHand);
      } else if (source.droppableId === "player-monsters") {
        const newMonsters = [...playerMonsters];
        const [removed] = newMonsters.splice(source.index, 1);
        newMonsters.splice(destination.index, 0, removed);
        setPlayerMonsters(newMonsters);
      } else if (source.droppableId === "player-spells") {
        const newSpells = [...playerSpells];
        const [removed] = newSpells.splice(source.index, 1);
        newSpells.splice(destination.index, 0, removed);
        setPlayerSpells(newSpells);
      } else if (source.droppableId === "opponent-hand") {
        const newHand = [...opponentHand];
        const [removed] = newHand.splice(source.index, 1);
        newHand.splice(destination.index, 0, removed);
        setOpponentHand(newHand);
      } else if (source.droppableId === "opponent-monsters") {
        const newMonsters = [...opponentMonsters];
        const [removed] = newMonsters.splice(source.index, 1);
        newMonsters.splice(destination.index, 0, removed);
        setOpponentMonsters(newMonsters);
      } else if (source.droppableId === "opponent-spells") {
        const newSpells = [...opponentSpells];
        const [removed] = newSpells.splice(source.index, 1);
        newSpells.splice(destination.index, 0, removed);
        setOpponentSpells(newSpells);
      }
    }
    // Hand to Monster Zone (Normal Summon)
    else if (
      source.droppableId === "player-hand" &&
      destination.droppableId === "player-monsters"
    ) {
      if (turnPlayer !== "player" || phase !== "Main Phase") {
        alert("You can only summon during your Main Phase.");
        return;
      }
      if (normalSummonUsed) {
        alert("You already Normal Summoned this turn.");
        return;
      }
      if (playerMonsters.length >= 5) {
        alert("Monster Zone full (5 cards).");
        return;
      }
      const card = playerHand[source.index];
      setPlayerHand(playerHand.filter((_, i) => i !== source.index));
      setPlayerMonsters([...playerMonsters, card]);
      setPlayerMonsterStates([
        ...playerMonsterStates,
        {
          position: "attack", // Default to attack position
          hasAttacked: false,
          hasChangedPosition: false,
        },
      ]);
      setNormalSummonUsed(true);
    }
    // Hand to Spell/Trap Zone
    else if (
      source.droppableId === "player-hand" &&
      destination.droppableId === "player-spells"
    ) {
      if (playerSpells.length >= 5) {
        alert("Spell/Trap Zone full (5 cards).");
        return;
      }
      const card = playerHand[source.index];
      setPlayerHand(playerHand.filter((_, i) => i !== source.index));
      setPlayerSpells([...playerSpells, card]);
    }
    // Monster Zone to Hand (only in your own Main Phase)
    else if (
      source.droppableId === "player-monsters" &&
      destination.droppableId === "player-hand"
    ) {
      if (turnPlayer !== "player" || phase !== "Main Phase") {
        alert(
          "You can only return cards to your hand during your own Main Phase."
        );
        return;
      }
      const newMonsters = [...playerMonsters];
      const [removed] = newMonsters.splice(source.index, 1);
      setPlayerMonsters(newMonsters);
      setPlayerHand([...playerHand, removed]);
    }
    // Spell/Trap Zone to Hand (only in Main Phase)
    else if (
      source.droppableId === "player-spells" &&
      destination.droppableId === "player-hand"
    ) {
      if (phase !== "Main Phase") {
        alert("You can only return cards to your hand during Main Phase.");
        return;
      }
      const newSpells = [...playerSpells];
      const [removed] = newSpells.splice(source.index, 1);
      setPlayerSpells(newSpells);
      setPlayerHand([...playerHand, removed]);
    }
    // Add similar logic for opponent if needed
  };
  // Draw a card from the deck
  const drawCard = () => {
    if (playerDeck.length === 0) {
      alert("No more cards in deck!");
      return;
    }
    const newDeck = [...playerDeck];
    const card = newDeck.shift();
    setPlayerDeck(newDeck);
    setPlayerHand([...playerHand, card]);
  };
  // End turn
  const endTurn = () => {
    // Discard if hand exceeds 6 before ending
    if (playerHand.length > 6) {
      const extra = playerHand.length - 6;
      alert(`You must discard ${extra} card(s).`);
      // Simple auto-discard from the end of the hand
      const newHand = [...playerHand].slice(0, 6);
      setPlayerHand(newHand);
      // Optional: add discarded cards to a "graveyard" state
      // setGraveyard([...graveyard, ...playerHand.slice(6)]);
    }
    // setIsPlayerTurn(!isPlayerTurn); // No longer needed, handled by turnPlayer/phase
    setTurnCount(turnCount + 1);
    // Draw happens at the start of the *next* turn
  };

  return (
    <div className="w-full min-h-screen flex flex-col bg-gray-950">
      <Navbar />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-yellow-500 mb-8">
            Yu-Gi-Oh! Duel Simulator
          </h1>

          {/* Deck Selection Modal */}
          {showDeckSelect && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
              <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md border border-gray-600 relative">
                <h3 className="text-lg font-bold text-white mb-4">
                  Select a Deck
                </h3>
                {savedDecks.length === 0 ? (
                  <p className="text-gray-400">
                    No saved decks found. Please create one in the Deck Builder.
                  </p>
                ) : (
                  <ul className="space-y-3 max-h-64 overflow-y-auto">
                    {savedDecks.map((d) => (
                      <li
                        key={d.name}
                        className="flex items-center justify-between bg-gray-700 rounded p-2"
                      >
                        <div>
                          <div className="font-semibold text-white">
                            {d.name}
                          </div>
                          <div className="text-xs text-gray-400">
                            {d.description}
                          </div>
                        </div>
                        <button
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs"
                          onClick={() => setSelectedDeckName(d.name)}
                        >
                          Use Deck
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Game Board */}
          <div className="bg-gray-800 rounded-lg p-6 mb-8">
            {/* Turn/Phase UI inside main board */}
            <div className="flex justify-between mb-6 items-center">
              <div style={{ width: "181.31px" }} className="flex-shrink-0">
                <p className="text-gray-300 font-semibold">
                  Turn:{" "}
                  <span
                    className={
                      turnPlayer === "player" ? "text-blue-400" : "text-red-400"
                    }
                  >
                    {turnPlayer === "player" ? "Your Turn" : "Opponent's Turn"}
                  </span>
                </p>
                <p className="text-gray-300 font-semibold">
                  Phase: <span className="text-yellow-400">{phase}</span>
                </p>
                {turnPlayer === "opponent" && (
                  <p className="text-sm text-gray-400 animate-pulse">
                    Opponent is making moves...
                  </p>
                )}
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
              {/* Option 2: Replace button with message during opponent's turn */}
              <div style={{ width: "181.31px" }} className="flex-shrink-0">
                {turnPlayer === "player" ? (
                  <button
                    onClick={nextPhase}
                    className="w-full px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-gray-800 mb-2"
                  >
                    {phase === "Draw Phase" ? "Draw" : "Next Phase"}
                  </button>
                ) : (
                  <p className="text-sm text-gray-400 animate-pulse py-2 text-center">
                    Opponent's turn...
                  </p>
                )}
              </div>
            </div>
            {/* Opponent's Field */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-300 mb-2">
                Opponent's Field
              </h2>
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="opponent-field" direction="horizontal">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="bg-gray-700 rounded-lg p-4 min-h-32 flex gap-4 border border-gray-600"
                    >
                      {opponentMonsters.map((card, index) => (
                        <Draggable
                          key={`${card.id}-${index}`}
                          draggableId={`${card.id}-${index}`}
                          index={index}
                        >
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`bg-gray-800 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border ${
                                battlePhaseState === "attacking"
                                  ? "cursor-pointer hover:border-red-400"
                                  : "border-gray-600"
                              }`}
                              onClick={() => {
                                if (
                                  battlePhaseState === "attacking" &&
                                  selectedAttacker !== null
                                ) {
                                  handleSelectTarget(index);
                                }
                              }}
                              style={{ position: "relative" }}
                            >
                              <img
                                src={card.image || "/images/background.png"}
                                alt={card.name}
                                className="w-full h-full object-cover"
                              />
                              {card.atk && (
                                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-xs text-white text-center">
                                  ATK: {card.atk}
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {/* Add opponent's spell/trap cards to the same field */}
                      {opponentSpells.map((card, index) => (
                        <Draggable
                          key={`${card.id}-${index + opponentMonsters.length}`}
                          draggableId={`${card.id}-${
                            index + opponentMonsters.length
                          }`}
                          index={index + opponentMonsters.length}
                        >
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className="bg-gray-800 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border border-gray-600"
                            >
                              <img
                                src={card.image || "/images/background.png"}
                                alt={card.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {/* Direct Attack Option */}
                      {opponentMonsters.length === 0 &&
                        battlePhaseState === "attacking" && (
                          <div
                            className="bg-red-800 rounded-md w-24 h-36 flex-shrink-0 overflow-hidden border border-red-500 cursor-pointer flex items-center justify-center"
                            onClick={() => handleSelectTarget(null, true)}
                          >
                            <div className="text-white text-center p-2">
                              <div className="font-bold">Direct</div>
                              <div className="font-bold">Attack</div>
                              <div className="text-xs mt-2">
                                Click to attack directly
                              </div>
                            </div>
                          </div>
                        )}
                      {opponentMonsters.length === 0 &&
                        opponentSpells.length === 0 && (
                          <div className="w-full flex items-center justify-center">
                            <p className="text-gray-400">
                              Opponent’s field is empty
                            </p>
                          </div>
                        )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
              {/* Battle Log Display */}
              {phase === "Battle Phase" && battleLog.length > 0 && (
                <div className="mb-4 p-3 bg-gray-900 rounded-lg">
                  <h3 className="text-md font-medium text-yellow-400 mb-2">
                    Battle Log
                  </h3>
                  <div className="max-h-32 overflow-y-auto">
                    {battleLog.map((log, index) => (
                      <p key={index} className="text-sm text-gray-300 mb-1">
                        {log}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Player's Field and Hand (Hand below Field, both in one DragDropContext) */}
            <div className="mb-8">
              <h2 className="text-lg font-medium text-gray-300 mb-2">
                Your Field
              </h2>
              <DragDropContext onDragEnd={onDragEnd}>
                {/* Player's Field */}
                <Droppable droppableId="player-monsters" direction="horizontal">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="bg-gray-700 rounded-lg p-4 min-h-32 flex gap-4 border border-gray-600 mb-6"
                    >
                      {playerMonsters.map((card, index) => {
                        const monsterState = playerMonsterStates[index] || {
                          position: "attack",
                        };
                        return (
                          <Draggable
                            key={`${card.id}-${index}`}
                            draggableId={`${card.id}-${index}`}
                            index={index}
                          >
                            {(provided) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`bg-gray-800 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border ${
                                  selectedAttacker === index
                                    ? "border-yellow-400 ring-2 ring-yellow-400"
                                    : "border-gray-600"
                                } ${
                                  phase === "Battle Phase" &&
                                  turnPlayer === "player" &&
                                  !hasAttacked[index]
                                    ? "cursor-pointer hover:border-blue-400"
                                    : ""
                                } relative`}
                                onClick={() => {
                                  if (
                                    phase === "Battle Phase" &&
                                    turnPlayer === "player" &&
                                    battlePhaseState === "selecting" &&
                                    !hasAttacked[index]
                                  ) {
                                    handleSelectAttacker(index);
                                  }
                                }}
                              >
                                <img
                                  src={card.image}
                                  alt={card.name}
                                  className="w-full h-full object-cover"
                                />
                                {/* Position indicator */}
                                <div
                                  className={`absolute top-1 left-1 px-1 text-xs font-bold rounded ${
                                    monsterState.position === "attack"
                                      ? "bg-red-600 text-white"
                                      : "bg-blue-600 text-white"
                                  }`}
                                >
                                  {monsterState.position === "attack"
                                    ? "ATK"
                                    : "DEF"}
                                </div>
                                {/* Stats display */}
                                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-xs text-white p-1">
                                  <div>ATK: {card.atk || 0}</div>
                                  <div>DEF: {card.def || 0}</div>
                                </div>
                                {/* Flip position button */}
                                {phase === "Main Phase" &&
                                  turnPlayer === "player" && (
                                    <button
                                      className="absolute top-6 left-1 bg-green-600 text-white text-xs px-1 rounded hover:bg-green-700"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        changeMonsterPosition(index);
                                      }}
                                    >
                                      Flip
                                    </button>
                                  )}
                                {/* Attack status */}
                                {hasAttacked[index] && (
                                  <div className="absolute top-1 right-1 bg-gray-800 text-xs text-white px-1 rounded">
                                    Attacked
                                  </div>
                                )}
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {playerMonsters.length === 0 && (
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
                {/* Player's Hand (directly below field) */}
                <h2 className="text-lg font-medium text-gray-300 mb-2 mt-8">
                  Your Hand
                </h2>
                <Droppable droppableId="player-hand" direction="horizontal">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="bg-gray-700 rounded-lg p-4 flex gap-4 overflow-x-auto border border-gray-600 items-center"
                      style={{ height: "12rem" }}
                    >
                      {playerHand.map((card, index) => (
                        <Draggable
                          key={`${card.id}-${index}`}
                          draggableId={`${card.id}-${index}`}
                          index={index}
                        >
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={
                                "bg-gray-800 rounded-md w-24 h-36 flex-shrink-0 overflow-hidden border border-gray-600 hover:border-yellow-400 transition-transform hover:-translate-y-2 hover:scale-105 hover:z-10"
                              }
                            >
                              <img
                                src={card.image}
                                alt={card.name}
                                className="w-full h-full object-cover"
                              />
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
