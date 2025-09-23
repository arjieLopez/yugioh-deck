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
  // Graveyard modal state
  const [showGraveyard, setShowGraveyard] = useState(false);
  // Continuous Spell/Trap state
  const [continuousSpells, setContinuousSpells] = useState([]);
  const [continuousTraps, setContinuousTraps] = useState([]);
  // Trap trigger checker
  const checkTrapTriggers = (triggerType, eventData = {}) => {
    playerSpells.forEach((card, index) => {
      if (card.cardType === "trap") {
        const trapName = card.name.toLowerCase();
        // Check if this trap should trigger based on the event
        if (
          triggerType === "attack" &&
          (trapName.includes("mirror force") ||
            trapName.includes("magic cylinder"))
        ) {
          activateTrapEffect(index, card, "attack");
        } else if (
          triggerType === "summon" &&
          trapName.includes("solemn warning")
        ) {
          activateTrapEffect(index, card, "summon");
        }
      }
    });
  };
  // Spell/Trap effect functions
  // Function to add a card to graveyard
  const sendToGraveyard = (card) => {
    // Only add player's cards to graveyard, not opponent's
    setGraveyard((prev) => [...prev, card]);
  };
  const activateSpellEffect = (spellIndex, spellCard) => {
    const spellName = spellCard.name.toLowerCase();
    // Handle continuous and field spells
    if (spellName.includes("continuous") || spellName.includes("field")) {
      // Continuous/Field spells stay on the field
      setContinuousSpells([...continuousSpells, spellCard]);
      setBattleLog([...battleLog, `${spellCard.name} activated! (Continuous)`]);
      // Remove from hand/zone
      const newSpells = [...playerSpells];
      newSpells.splice(spellIndex, 1);
      setPlayerSpells(newSpells);
      return;
    }
    // Basic spell effects - you can expand this with more cards
    if (spellName.includes("pot of greed")) {
      // Draw 2 cards
      if (playerDeck.length >= 2) {
        const newDeck = [...playerDeck];
        const drawnCards = newDeck.splice(0, 2);
        setPlayerDeck(newDeck);
        setPlayerHand([...playerHand, ...drawnCards]);
        setBattleLog([...battleLog, "Pot of Greed activated: Draw 2 cards!"]);
      }
    } else if (spellName.includes("dark hole")) {
      // Destroy all monsters on the field
      setPlayerMonsters([]);
      setOpponentMonsters([]);
      setPlayerMonsterStates([]);
      setOpponentMonsterStates([]);
      setBattleLog([
        ...battleLog,
        "Dark Hole activated: All monsters destroyed!",
      ]);
    } else if (spellName.includes("monster reborn")) {
      // Revive a monster from graveyard
      const monsterInGraveyard = graveyard.find(
        (card) => card.cardType === "monster"
      );
      if (monsterInGraveyard && playerMonsters.length < 5) {
        setPlayerMonsters([...playerMonsters, monsterInGraveyard]);
        setPlayerMonsterStates([
          ...playerMonsterStates,
          {
            position: "attack",
            hasAttacked: false,
            hasChangedPosition: false,
          },
        ]);
        setGraveyard(
          graveyard.filter((card) => card.id !== monsterInGraveyard.id)
        );
        setBattleLog([
          ...battleLog,
          `Monster Reborn activated: Revived ${monsterInGraveyard.name}!`,
        ]);
      }
    } else if (spellName.includes("mystical space typhoon")) {
      // Destroy one spell/trap card
      if (opponentSpells.length > 0) {
        const destroyedCard = opponentSpells[0];
        setOpponentSpells(opponentSpells.slice(1));
        setGraveyard([...graveyard, destroyedCard]);
        setBattleLog([
          ...battleLog,
          `Mystical Space Typhoon destroyed opponent's ${destroyedCard.name}!`,
        ]);
      }
    } else {
      // Default effect for unknown spells
      setBattleLog([...battleLog, `${spellCard.name} activated!`]);
    }
    // Move spell to graveyard after activation (player's spell)
    const newSpells = [...playerSpells];
    const activatedSpell = newSpells.splice(spellIndex, 1)[0];
    setPlayerSpells(newSpells);
    sendToGraveyard(activatedSpell);
  };

  const activateTrapEffect = (trapIndex, trapCard, triggerType) => {
    const trapName = trapCard.name.toLowerCase();
    // Basic trap effects
    if (trapName.includes("mirror force") && triggerType === "attack") {
      // Destroy all attacking monsters
      setOpponentMonsters([]);
      setOpponentMonsterStates([]);
      setBattleLog([
        ...battleLog,
        "Mirror Force activated: All opponent's monsters destroyed!",
      ]);
    } else if (
      trapName.includes("magic cylinder") &&
      triggerType === "attack"
    ) {
      // Reflect attack damage
      const damage = 1000; // Example damage
      updateOpponentLifePoints(opponentLifePoints - damage);
      setBattleLog([
        ...battleLog,
        `Magic Cylinder activated: Reflected ${damage} damage!`,
      ]);
    } else if (
      trapName.includes("solemn warning") &&
      triggerType === "summon"
    ) {
      // Negate summon and pay 2000 LP
      updateLifePoints(lifePoints - 2000);
      setBattleLog([
        ...battleLog,
        "Solemn Warning activated: Summon negated! Paid 2000 LP.",
      ]);
    } else {
      // Default effect for unknown traps
      setBattleLog([...battleLog, `${trapCard.name} activated!`]);
    }
    // Move trap to graveyard after activation (player's trap)
    const newTraps = [...playerSpells];
    const activatedTrap = newTraps.splice(trapIndex, 1)[0];
    setPlayerSpells(newTraps);
    sendToGraveyard(activatedTrap);
  };
  // Reset attack and position change status for all monsters
  const resetAttackStatus = () => {
    setHasAttacked(new Array(playerMonsters.length).fill(false));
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
          updateLifePoints(lifePoints - damage);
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
        // Opponent wins - player's monster destroyed
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        const damage = attackerATK - defenderATK;
        updateLifePoints(lifePoints - damage);
        newBattleLog.push(
          `Opponent's ${attacker.name} destroys your ${defender.name} and deals ${damage} damage!`
        );
        // Add player's destroyed monster to graveyard
        sendToGraveyard(defender);
      } else if (defenderATK > attackerATK) {
        // Player wins - opponent's monster destroyed
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== attackerIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== attackerIndex
        );
        const damage = defenderATK - attackerATK;
        updateOpponentLifePoints(opponentLifePoints - damage);
        newBattleLog.push(
          `Your ${defender.name} destroys opponent's ${attacker.name} and they take ${damage} damage!`
        );
        // Opponent's card destroyed - NOT added to graveyard
      } else {
        // Both destroyed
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
        // Only add player's card to graveyard
        sendToGraveyard(defender);
      }
    } else {
      // Attack vs Defense
      if (attackerATK > defenderDEF) {
        // Defender destroyed
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        newBattleLog.push(
          `Opponent's ${attacker.name} destroys your ${defender.name} in defense position!`
        );
        // Add player's destroyed monster to graveyard
        sendToGraveyard(defender);
      } else if (attackerATK < defenderDEF) {
        // Attacker takes damage
        const damage = defenderDEF - attackerATK;
        updateOpponentLifePoints(opponentLifePoints - damage);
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
    if (gameOver) return;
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
  // Spell/Trap and graveyard state
  const [activeSpells, setActiveSpells] = useState([]);
  const [activeTraps, setActiveTraps] = useState([]);
  const [graveyard, setGraveyard] = useState([]);
  const handleSelectAttacker = (monsterIndex) => {
    if (gameOver) return;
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
    // Check if this monster has already attacked this turn
    if (hasAttacked[selectedAttacker]) {
      alert("This monster has already attacked this turn!");
      setSelectedAttacker(null);
      setBattlePhaseState("selecting");
      return;
    }

    if (isDirectAttack && opponentMonsters.length === 0) {
      // Direct attack
      const attacker = playerMonsters[selectedAttacker];
      const damage = attacker.atk || 1000;
      updateOpponentLifePoints(opponentLifePoints - damage);
      setBattleLog([
        ...battleLog,
        `${attacker.name} directly attacks for ${damage} damage!`,
      ]);
      // Mark attacker as having attacked
      const newHasAttacked = [...hasAttacked];
      newHasAttacked[selectedAttacker] = true;
      setHasAttacked(newHasAttacked);
    } else if (!isDirectAttack) {
      // Attack opponent's monster
      setSelectedTarget(targetIndex);
      resolveBattle(selectedAttacker, targetIndex);
      return; // Don't reset here - resolveBattle will handle it
    }
    // Reset selection
    setSelectedAttacker(null);
    setBattlePhaseState("selecting");
  };

  const resolveBattle = (attackerIndex, defenderIndex) => {
    // Check if this monster has already attacked this turn
    if (hasAttacked[attackerIndex]) {
      alert("This monster has already attacked this turn!");
      return;
    }

    // Helper to send destroyed monsters to graveyard (player's cards only)
    const sendDestroyedToGraveyard = (oldArr, newArr, isPlayerCard) => {
      if (oldArr.length > newArr.length) {
        // Find which card was removed
        for (let i = 0; i < oldArr.length; i++) {
          if (!newArr.includes(oldArr[i])) {
            // Only send to graveyard if it's player's card
            if (isPlayerCard) {
              sendToGraveyard(oldArr[i]);
            }
            break; // Only one card should be removed
          }
        }
      }
    };

    // Check for trap triggers before resolving battle
    checkTrapTriggers("attack");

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
        // Attacker wins - opponent's monster destroyed
        newOpponentMonsters = newOpponentMonsters.filter(
          (_, i) => i !== defenderIndex
        );
        newOpponentMonsterStates = newOpponentMonsterStates.filter(
          (_, i) => i !== defenderIndex
        );
        damage = attackerATK - defenderATK;
        updateOpponentLifePoints(opponentLifePoints - damage);
        newBattleLog.push(
          `${attacker.name} destroys ${defender.name} and deals ${damage} damage!`
        );
        // Opponent's card destroyed - don't add to player's graveyard
      } else if (defenderATK > attackerATK) {
        // Defender wins - player's monster destroyed
        newPlayerMonsters = newPlayerMonsters.filter(
          (_, i) => i !== attackerIndex
        );
        newPlayerMonsterStates = newPlayerMonsterStates.filter(
          (_, i) => i !== attackerIndex
        );
        damage = defenderATK - attackerATK;
        updateLifePoints(lifePoints - damage);
        newBattleLog.push(
          `${defender.name} destroys ${attacker.name} and you take ${damage} damage!`
        );
        // Player's card destroyed - add to graveyard
        sendDestroyedToGraveyard(playerMonsters, newPlayerMonsters, true);
      } else {
        // Both destroyed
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
        // Only add player's card to graveyard
        sendDestroyedToGraveyard(playerMonsters, newPlayerMonsters, true);
        // Opponent's card NOT added to graveyard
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
        // Opponent's card destroyed - don't add to player's graveyard
      } else if (attackerATK < defenderDEF) {
        // Attacker takes damage
        damage = defenderDEF - attackerATK;
        updateLifePoints(lifePoints - damage);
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

    // Mark attacker as having attacked (CRITICAL FIX)
    const newHasAttacked = [...hasAttacked];
    newHasAttacked[attackerIndex] = true;
    setHasAttacked(newHasAttacked);

    // Reset battle phase state
    setSelectedAttacker(null);
    setBattlePhaseState("selecting");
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
  // Game over state
  const [gameOver, setGameOver] = useState(null);

  // Phase logic
  function startDrawPhase() {
    if (turnPlayer === "player") {
      if (playerDeck.length === 0) {
        setGameOver("lose");
        return;
      }
      const [drawn, ...rest] = playerDeck;
      setPlayerHand([...playerHand, drawn]);
      setPlayerDeck(rest);
      setPhase("Main Phase");
      setNormalSummonUsed(false); // Reset summon flag at start of turn
    } else {
      if (opponentDeck.length === 0) {
        setGameOver("win");
        return;
      }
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
      // Clean up temporary active spells/traps, but keep continuous cards
      setActiveSpells([]);
      setActiveTraps([]);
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
    if (gameOver) return;
    setIsOpponentThinking(true);
    try {
      // Draw Phase
      if (phase === "Draw Phase") {
        if (opponentDeck.length === 0) {
          setGameOver("win");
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
        // Opponent AI logic for Main Phase - monsters first
        if (
          !normalSummonUsed &&
          opponentHand.length > 0 &&
          opponentMonsters.length < 5
        ) {
          // Find only monster cards in hand
          const monsterCards = opponentHand.filter(
            (card) => card.cardType === "monster"
          );
          if (monsterCards.length > 0) {
            // Select a random monster to summon
            const randomIndex = Math.floor(Math.random() * monsterCards.length);
            const monsterToSummon = monsterCards[randomIndex];
            setOpponentHand(
              opponentHand.filter((card) => card.id !== monsterToSummon.id)
            );
            setOpponentMonsters([...opponentMonsters, monsterToSummon]);
            setOpponentMonsterStates([
              ...opponentMonsterStates,
              {
                position: Math.random() > 0.5 ? "attack" : "defense",
                hasAttacked: false,
                hasChangedPosition: false,
              },
            ]);
            setNormalSummonUsed(true);
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }
        }

        // Opponent spell activation logic
        if (opponentSpells.length > 0) {
          const spellCards = opponentSpells.filter(
            (card) => card.cardType === "spell"
          );
          for (const spell of spellCards) {
            // Simple AI: 70% chance to activate each spell
            if (Math.random() < 0.7) {
              const spellIndex = opponentSpells.findIndex(
                (c) => c.id === spell.id
              );
              activateOpponentSpell(spellIndex, spell);
              await new Promise((resolve) => setTimeout(resolve, 1000));
            }
          }
        }

        // Also consider playing spell/trap cards from hand
        if (opponentHand.length > 0 && opponentSpells.length < 5) {
          // Find only spell/trap cards in hand
          const spellTrapCards = opponentHand.filter(
            (card) => card.cardType === "spell" || card.cardType === "trap"
          );
          if (spellTrapCards.length > 0) {
            // 50% chance to play a spell/trap card
            if (Math.random() > 0.5) {
              const randomIndex = Math.floor(
                Math.random() * spellTrapCards.length
              );
              const cardToPlay = spellTrapCards[randomIndex];
              setOpponentHand(
                opponentHand.filter((card) => card.id !== cardToPlay.id)
              );
              setOpponentSpells([...opponentSpells, cardToPlay]);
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

  // Add opponent spell activation function
  const activateOpponentSpell = (spellIndex, spellCard) => {
    const spellName = spellCard.name.toLowerCase();

    if (spellName.includes("pot of greed")) {
      if (opponentDeck.length >= 2) {
        const newDeck = [...opponentDeck];
        const drawnCards = newDeck.splice(0, 2);
        setOpponentDeck(newDeck);
        setOpponentHand([...opponentHand, ...drawnCards]);
        setBattleLog([
          ...battleLog,
          "Opponent activated Pot of Greed: Drew 2 cards!",
        ]);
      }
    } else if (spellName.includes("dark hole")) {
      setPlayerMonsters([]);
      setOpponentMonsters([]);
      setPlayerMonsterStates([]);
      setOpponentMonsterStates([]);
      setBattleLog([
        ...battleLog,
        "Opponent activated Dark Hole: All monsters destroyed!",
      ]);
    }
    // Move spell to graveyard - but opponent's spells should NOT go to player's graveyard
    const newSpells = [...opponentSpells];
    const activatedSpell = newSpells.splice(spellIndex, 1)[0];
    setOpponentSpells(newSpells);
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
      // Convert deck cards to game format with proper type handling
      const deckCards = found.cards.map((card, idx) => {
        const isMonster = card.type && card.type.includes("Monster");
        return {
          ...card,
          id: card.id ? String(card.id) + "-" + idx : "card-" + idx,
          image:
            card.card_images?.[0]?.image_url_small ||
            card.card_images?.[0]?.image_url ||
            "/images/background.png",
          // Only add ATK/DEF for monsters
          atk: isMonster ? card.atk || 0 : undefined,
          def: isMonster ? card.def || 0 : undefined,
          // Add a clear type indicator
          cardType: isMonster
            ? "monster"
            : card.type && card.type.includes("Spell")
            ? "spell"
            : card.type && card.type.includes("Trap")
            ? "trap"
            : "other",
        };
      });
      const shuffled = shuffleArray(deckCards);
      // Reset monster states
      setPlayerMonsterStates([]);
      setOpponentMonsterStates([]);
      setHasAttacked([]);
      // Reset graveyard when starting new game
      setGraveyard([]);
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
    if (gameOver) return;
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
    // Hand to Field (monsters or spells)
    else if (
      source.droppableId === "player-hand" &&
      destination.droppableId === "player-field"
    ) {
      const card = playerHand[source.index];
      if (turnPlayer !== "player" || phase !== "Main Phase") {
        alert("You can only play cards during your Main Phase.");
        return;
      }
      if (card.cardType === "monster") {
        // Monster summoning logic
        if (normalSummonUsed) {
          alert("You already Normal Summoned this turn.");
          return;
        }
        if (playerMonsters.length >= 5) {
          alert("Monster Zone full (5 cards).");
          return;
        }
        setPlayerHand(playerHand.filter((_, i) => i !== source.index));
        setPlayerMonsters([...playerMonsters, card]);
        setPlayerMonsterStates([
          ...playerMonsterStates,
          {
            position: "attack",
            hasAttacked: false,
            hasChangedPosition: false,
          },
        ]);
        setNormalSummonUsed(true);
        setBattleLog([...battleLog, `Summoned ${card.name} to the field`]);
      } else if (card.cardType === "spell" || card.cardType === "trap") {
        // Spell/Trap placement logic
        if (playerSpells.length >= 5) {
          alert("Spell/Trap Zone full (5 cards).");
          return;
        }
        setPlayerHand(playerHand.filter((_, i) => i !== source.index));
        setPlayerSpells([...playerSpells, card]);
        setBattleLog([...battleLog, `Set ${card.name} on the field`]);
      } else {
        alert("This card type cannot be played to the field.");
        return;
      }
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

  // Check for win/lose conditions
  const checkWinConditions = () => {
    // Player wins if opponent LP reaches 0
    if (opponentLifePoints <= 0) {
      setGameOver("win");
      return true;
    }
    return false;
  };

  const checkLoseConditions = () => {
    // Player loses if their LP reaches 0
    if (lifePoints <= 0) {
      setGameOver("lose");
      return true;
    }
    // Player loses if they can't draw a card during draw phase
    if (
      phase === "Draw Phase" &&
      turnPlayer === "player" &&
      playerDeck.length === 0
    ) {
      setGameOver("lose");
      return true;
    }
    return false;
  };

  // Check opponent win/lose conditions
  const checkOpponentWinConditions = () => {
    if (lifePoints <= 0) {
      // Opponent wins if player LP reaches 0
      return true;
    }
    return false;
  };

  const checkOpponentLoseConditions = () => {
    if (opponentLifePoints <= 0) {
      // Opponent loses if their LP reaches 0
      return true;
    }
    if (
      phase === "Draw Phase" &&
      turnPlayer === "opponent" &&
      opponentDeck.length === 0
    ) {
      // Opponent loses if they can't draw
      return true;
    }
    return false;
  };

  // Wrapped life point setters with game over check
  const updateLifePoints = (newLp) => {
    const updatedLp = Math.max(0, newLp);
    setLifePoints(updatedLp);
    if (updatedLp <= 0 && !gameOver) {
      setGameOver("lose");
    }
  };

  const updateOpponentLifePoints = (newLp) => {
    const updatedLp = Math.max(0, newLp);
    setOpponentLifePoints(updatedLp);
    if (updatedLp <= 0 && !gameOver) {
      setGameOver("win");
    }
  };

  useEffect(() => {
    // Check if game should immediately end (unlikely but possible)
    if (lifePoints <= 0) setGameOver("lose");
    if (opponentLifePoints <= 0) setGameOver("win");
  }, [lifePoints, opponentLifePoints]);

  // Properly resets all game state to initial values
  const resetGame = () => {
    setGameOver(null);
    setLifePoints(8000);
    setOpponentLifePoints(8000);
    setPlayerHand([]);
    setPlayerMonsters([]);
    setPlayerSpells([]);
    setOpponentMonsters([]);
    setOpponentSpells([]);
    setGraveyard([]);
    setPlayerMonsterStates([]);
    setOpponentMonsterStates([]);
    setHasAttacked([]);
    setContinuousSpells([]);
    setContinuousTraps([]);
    setActiveSpells([]);
    setActiveTraps([]);
    setBattleLog([]);
    setSelectedAttacker(null);
    setSelectedTarget(null);
    setBattlePhaseState("selecting");
    setTurnPlayer("player");
    setPhase("Draw Phase");
    setTurnCount(1);
    setNormalSummonUsed(false);
    setShowDeckSelect(true);
    setSelectedDeckName("");
    setPlayerDeck([]);
    setOpponentDeck([]);
    setOpponentHand([]);
  };

  return (
    <div className="w-full min-h-screen flex flex-col bg-gray-950">
      <Navbar />

      {/* Game Over Modal */}
      {gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80">
          <div className="bg-gradient-to-br from-[#0a1428] to-[#1a2338] rounded-2xl p-8 w-full max-w-md border-4 border-[#cea219] text-center shadow-2xl">
            <h2 className="text-4xl font-bold mb-4 text-[#cea219] drop-shadow-lg">
              {gameOver === "win" ? "🎉 VICTORY! 🎉" : "💀 DEFEAT! 💀"}
            </h2>

            <div className="text-2xl mb-6 text-white font-semibold">
              {gameOver === "win"
                ? "You defeated your opponent!"
                : "You have been defeated!"}
            </div>

            <div className="text-lg text-gray-300 mb-8">
              {gameOver === "lose" &&
                lifePoints <= 0 &&
                "Your Life Points reached 0!"}
              {gameOver === "lose" &&
                playerDeck.length === 0 &&
                "You couldn't draw a card!"}
              {gameOver === "win" &&
                opponentLifePoints <= 0 &&
                "Opponent's Life Points reached 0!"}
            </div>

            {/* Option 5 Buttons */}
            <div className="flex justify-center space-x-6">
              <button
                onClick={() => resetGame()}
                className="px-8 py-3 bg-gradient-to-r from-[#1a2338] to-[#2a3655] hover:from-[#2a3655] hover:to-[#3a4675] text-[#cea219] rounded-xl font-bold transition-all duration-300 shadow-2xl border-2 border-[#cea219] hover:scale-105 hover:shadow-yellow-500/20"
              >
                <span className="flex items-center justify-center">
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  New Duel
                </span>
              </button>

              <button
                onClick={() => {
                  resetGame();
                  // Delay to ensure state reset before reinitializing
                  setTimeout(() => {
                    if (selectedDeckName) {
                      const found = savedDecks.find(
                        (d) => d.name === selectedDeckName
                      );
                      if (found) {
                        const deckCards = found.cards.map((card, idx) => ({
                          ...card,
                          id: card.id
                            ? String(card.id) + "-" + idx
                            : "card-" + idx,
                          image:
                            card.card_images?.[0]?.image_url_small ||
                            "/images/background.png",
                          atk: card.type?.includes("Monster")
                            ? card.atk || 0
                            : undefined,
                          def: card.type?.includes("Monster")
                            ? card.def || 0
                            : undefined,
                          cardType: card.type?.includes("Monster")
                            ? "monster"
                            : card.type?.includes("Spell")
                            ? "spell"
                            : card.type?.includes("Trap")
                            ? "trap"
                            : "other",
                        }));
                        const shuffled = shuffleArray(deckCards);
                        setPlayerDeck(shuffled.slice(5));
                        setPlayerHand(shuffled.slice(0, 5));
                        setOpponentDeck(shuffled.slice(5));
                        setOpponentHand(shuffled.slice(0, 5));
                        setShowDeckSelect(false);
                      }
                    }
                  }, 100);
                }}
                className="px-8 py-3 bg-gradient-to-r from-[#cea219] to-[#e6b422] hover:from-[#e6b422] hover:to-[#f0c34d] text-[#0a1428] rounded-xl font-bold transition-all duration-300 shadow-2xl border-2 border-[#cea219] hover:scale-105 hover:shadow-yellow-500/30"
              >
                <span className="flex items-center justify-center">
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Rematch!
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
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
          {!gameOver && (
            <div className="bg-gray-800 rounded-lg p-6 mb-8">
              {/* Turn/Phase UI inside main board */}
              <div className="flex justify-between mb-6 items-center">
                <div style={{ width: "181.31px" }} className="flex-shrink-0">
                  <p className="text-gray-300 font-semibold">
                    Turn:{" "}
                    <span
                      className={
                        turnPlayer === "player"
                          ? "text-blue-400"
                          : "text-red-400"
                      }
                    >
                      {turnPlayer === "player"
                        ? "Your Turn"
                        : "Opponent's Turn"}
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
                        className="px-2 py-1 bg-gray-700 rounded-l-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() =>
                          updateOpponentLifePoints(opponentLifePoints - 100)
                        }
                        disabled={gameOver}
                      >
                        <MinusIcon size={16} />
                      </button>
                      <button
                        className="px-2 py-1 bg-gray-700 rounded-r-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() =>
                          updateOpponentLifePoints(opponentLifePoints + 100)
                        }
                        disabled={gameOver}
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
                        className="px-2 py-1 bg-gray-700 rounded-l-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => updateLifePoints(lifePoints - 100)}
                        disabled={gameOver}
                      >
                        <MinusIcon size={16} />
                      </button>
                      <button
                        className="px-2 py-1 bg-gray-700 rounded-r-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => updateLifePoints(lifePoints + 100)}
                        disabled={gameOver}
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
                      disabled={gameOver}
                      className="w-full px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 focus:ring-offset-gray-800 mb-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
                  <Droppable
                    droppableId="opponent-field"
                    direction="horizontal"
                  >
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
                            key={`${card.id}-${
                              index + opponentMonsters.length
                            }`}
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
                                className="bg-gray-800 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border border-gray-600 relative"
                              >
                                <img
                                  src={card.image || "/images/background.png"}
                                  alt={card.name}
                                  className="w-full h-full object-cover"
                                />
                                {/* Spell/Trap type indicator */}
                                <div
                                  className={`absolute top-1 left-1 px-1 text-xs font-bold rounded ${
                                    card.cardType === "spell"
                                      ? "bg-green-600 text-white"
                                      : card.cardType === "trap"
                                      ? "bg-purple-600 text-white"
                                      : "bg-gray-600 text-white"
                                  }`}
                                >
                                  {card.cardType === "spell" ? "S" : "T"}
                                </div>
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
                  {/* Player's Combined Field (Monsters + Spells/Traps/Continuous) */}
                  <Droppable droppableId="player-field" direction="horizontal">
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className="bg-gray-700 rounded-lg p-4 min-h-32 flex gap-4 border border-gray-600 mb-6"
                      >
                        {/* Render monsters first */}
                        {playerMonsters.map((card, index) => {
                          const monsterState = playerMonsterStates[index] || {
                            position: "attack",
                          };
                          return (
                            <Draggable
                              key={`monster-${card.id}-${index}`}
                              draggableId={`monster-${card.id}-${index}`}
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
                                    !hasAttacked[index] &&
                                    battlePhaseState === "selecting"
                                      ? "cursor-pointer hover:border-blue-400"
                                      : "cursor-default"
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
                                  {/* Attack status indicator */}
                                  {hasAttacked[index] && (
                                    <div className="absolute top-1 right-1 bg-red-600 text-white text-xs px-1 rounded">
                                      Attacked
                                    </div>
                                  )}
                                  {/* Only show hover effect if can attack */}
                                  {phase === "Battle Phase" &&
                                    turnPlayer === "player" &&
                                    !hasAttacked[index] &&
                                    battlePhaseState === "selecting" && (
                                      <div className="absolute inset-0 bg-blue-400 opacity-0 hover:opacity-20 transition-opacity rounded-md pointer-events-none" />
                                    )}
                                </div>
                              )}
                            </Draggable>
                          );
                        })}
                        {/* Render normal spells/traps after monsters */}
                        {playerSpells.map((card, index) => (
                          <Draggable
                            key={`spell-${card.id}-${index}`}
                            draggableId={`spell-${card.id}-${index}`}
                            index={playerMonsters.length + index}
                          >
                            {(provided) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className="bg-gray-800 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border border-gray-600 relative"
                              >
                                <img
                                  src={card.image}
                                  alt={card.name}
                                  className="w-full h-full object-cover"
                                />
                                {/* Spell/Trap type indicator */}
                                <div
                                  className={`absolute top-1 left-1 px-1 text-xs font-bold rounded ${
                                    card.cardType === "spell"
                                      ? "bg-green-600 text-white"
                                      : card.cardType === "trap"
                                      ? "bg-purple-600 text-white"
                                      : "bg-gray-600 text-white"
                                  }`}
                                >
                                  {card.cardType === "spell" ? "S" : "T"}
                                </div>
                                {/* Activation button for spells only */}
                                {card.cardType === "spell" &&
                                  turnPlayer === "player" &&
                                  phase === "Main Phase" && (
                                    <button
                                      className="absolute bottom-1 left-1 right-1 bg-blue-600 text-white text-xs px-1 rounded hover:bg-blue-700"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        activateSpellEffect(index, card);
                                      }}
                                    >
                                      Activate
                                    </button>
                                  )}
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {/* Render continuous spells after normal spells/traps */}
                        {continuousSpells.map((card, index) => (
                          <div
                            key={`continuous-spell-${card.id}-${index}`}
                            className="bg-green-900 rounded-md w-20 h-28 flex-shrink-0 overflow-hidden border-2 border-green-500 relative opacity-90"
                          >
                            <img
                              src={card.image}
                              alt={card.name}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-1 left-1 px-1 text-xs font-bold rounded bg-green-700 text-white">
                              CONT
                            </div>
                          </div>
                        ))}
                        {playerMonsters.length === 0 &&
                          playerSpells.length === 0 &&
                          continuousSpells.length === 0 && (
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
                                  "bg-gray-800 rounded-md w-24 h-36 flex-shrink-0 overflow-hidden border border-gray-600 hover:border-yellow-400 transition-transform hover:-translate-y-2 hover:scale-105 hover:z-10 relative"
                                }
                              >
                                <img
                                  src={card.image}
                                  alt={card.name}
                                  className="w-full h-full object-cover"
                                />
                                {/* Card type indicator */}
                                <div
                                  className={`absolute top-1 left-1 px-1 text-xs font-bold rounded ${
                                    card.cardType === "monster"
                                      ? "bg-red-600 text-white"
                                      : card.cardType === "spell"
                                      ? "bg-green-600 text-white"
                                      : card.cardType === "trap"
                                      ? "bg-purple-600 text-white"
                                      : "bg-gray-600 text-white"
                                  }`}
                                >
                                  {card.cardType?.charAt(0).toUpperCase()}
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
          )}
          {/* Game Instructions */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-bold text-yellow-500 mb-4">
              How to Play - Current Mechanics
            </h2>
            <ol className="list-decimal list-inside space-y-3 text-gray-300">
              <li className="font-semibold text-yellow-400">Turn Structure:</li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>
                  <span className="font-medium">Draw Phase:</span> Draw 1 card
                  automatically
                </li>
                <li>
                  <span className="font-medium">Main Phase:</span> Summon
                  monsters, set spells/traps, change positions
                </li>
                <li>
                  <span className="font-medium">Battle Phase:</span> Attack
                  opponent's monsters or directly
                </li>
                <li>
                  <span className="font-medium">End Phase:</span> Discard down
                  to 6 cards if needed
                </li>
              </ul>

              <li className="font-semibold text-yellow-400">
                Monster Zone Rules:
              </li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>Maximum 5 monsters on field</li>
                <li>Drag monsters from hand to summon (Main Phase only)</li>
                <li>One Normal Summon per turn</li>
                <li>Click "Flip" button to change position (ATK/DEF)</li>
                <li>Can only change position once per turn</li>
              </ul>

              <li className="font-semibold text-yellow-400">
                Spell/Trap Zone Rules:
              </li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>Maximum 5 spells/traps on field</li>
                <li>Drag spells/traps from hand to set them</li>
                <li>Click "Activate" to use spell/trap effects</li>
                <li>Spells go to graveyard after activation</li>
                <li>Traps can be activated in response to actions</li>
              </ul>

              <li className="font-semibold text-yellow-400">
                Battle Mechanics:
              </li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>Select attacker during your Battle Phase</li>
                <li>Click opponent's monster to attack it</li>
                <li>Click "Direct Attack" area if no monsters</li>
                <li>ATK vs ATK: Higher ATK wins, difference as damage</li>
                <li>
                  ATK vs DEF: Destroy if ATK &gt; DEF, take damage if ATK &lt;
                  DEF
                </li>
                <li>Monsters can only attack once per turn</li>
              </ul>

              <li className="font-semibold text-yellow-400">
                Card Effects Implemented:
              </li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>
                  <span className="text-green-400">Pot of Greed:</span> Draw 2
                  cards
                </li>
                <li>
                  <span className="text-green-400">Dark Hole:</span> Destroy all
                  monsters
                </li>
                <li>
                  <span className="text-green-400">Monster Reborn:</span> Revive
                  from graveyard
                </li>
                <li>
                  <span className="text-purple-400">Mirror Force:</span> Destroy
                  attacking monsters
                </li>
                <li>
                  <span className="text-purple-400">Magic Cylinder:</span>{" "}
                  Reflect attack damage
                </li>
                <li>
                  <span className="text-purple-400">Solemn Warning:</span>{" "}
                  Negate summons (pay 2000 LP)
                </li>
              </ul>

              <li className="font-semibold text-yellow-400">
                Graveyard System:
              </li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>Click the purple portal button to view graveyard</li>
                <li>Destroyed monsters go to graveyard</li>
                <li>Used spells/traps go to graveyard</li>
                <li>Some cards can interact with graveyard</li>
              </ul>

              <li className="font-semibold text-yellow-400">Win Conditions:</li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>Reduce opponent's Life Points to 0</li>
                <li>Opponent cannot draw a card during Draw Phase</li>
                <li>Opponent surrenders</li>
              </ul>

              <li className="font-semibold text-yellow-400">Controls:</li>
              <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                <li>Drag &amp; drop cards between zones</li>
                <li>+/- buttons to adjust Life Points</li>
                <li>"Next Phase" button to progress turns</li>
                <li>Click monsters to attack/select</li>
                <li>Click buttons on cards to activate effects</li>
              </ul>
            </ol>
          </div>
        </div>
      </main>
      {/* Fixed Graveyard Button in Bottom Right */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setShowGraveyard(!showGraveyard)}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-purple-900 border-2 border-purple-500 hover:bg-purple-700 transition-all hover:scale-110 shadow-lg"
          title="View Graveyard"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
          {graveyard.length > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {graveyard.length}
            </span>
          )}
        </button>
      </div>
      {/* Fixed Graveyard Modal in Bottom Right */}
      {showGraveyard && (
        <div className="fixed bottom-20 right-6 z-50">
          <div className="bg-gray-800 rounded-lg p-4 w-80 border border-purple-500 shadow-lg">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold text-yellow-400">Graveyard</h3>
              <button
                className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-700"
                onClick={() => setShowGraveyard(false)}
              >
                <svg
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  ></path>
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
              {graveyard.map((card, index) => (
                <div
                  key={index}
                  className="bg-gray-700 rounded-md w-16 h-24 flex-shrink-0 overflow-hidden relative"
                >
                  <img
                    src={card.image || "/images/background.png"}
                    alt={card.name}
                    className="w-full h-full object-cover"
                  />
                  {/* Card type indicator */}
                  <div
                    className={`absolute top-1 left-1 px-1 text-xs font-bold rounded ${
                      card.cardType === "monster"
                        ? "bg-red-600 text-white"
                        : card.cardType === "spell"
                        ? "bg-green-600 text-white"
                        : card.cardType === "trap"
                        ? "bg-purple-600 text-white"
                        : "bg-gray-600 text-white"
                    }`}
                  >
                    {card.cardType?.charAt(0).toUpperCase()}
                  </div>
                </div>
              ))}
            </div>
            {graveyard.length === 0 && (
              <p className="text-gray-400 text-center py-4">
                Graveyard is empty
              </p>
            )}
            <div className="mt-3 text-xs text-gray-400">
              Total: {graveyard.length} cards
            </div>
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
};
export default Game;
