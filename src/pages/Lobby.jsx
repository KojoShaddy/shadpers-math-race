import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { Car, Bike, Play } from 'lucide-react';
import { generateProblem } from '../utils/mathLogic';

const Lobby = () => {
  const { raceId } = useParams();
  const navigate = useNavigate();
  const [race, setRace] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // A simple hack to check if we're technically on the same machine as admin or if we can start
    // We could pass an admin flag, but for simplicity, we provide the Start Race button to anyone
    // but typically the admin would click it.
    const currentPlayerID = localStorage.getItem('currentPlayerID');
    if (!currentPlayerID) {
      setIsAdmin(true); // If no player ID local storage, likely admin viewer
    }

    const unsub = onSnapshot(doc(db, 'races', raceId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setRace(data);

        // If status changes to active, redirect everyone
        if (data.status === 'active') {
          navigate(`/race/${raceId}`);
        }
      }
    });

    return () => unsub();
  }, [raceId, navigate]);

  const startRace = async () => {
    if (!race || race.status !== 'waiting') return;

    // Initialize positions and scores for all players
    const initialPositions = {};
    const initialScores = {};
    const currentProblems = {};
    race.players.forEach(p => {
      initialPositions[p.playerID] = 0; // Starts at line 0
      initialScores[p.playerID] = 0;
      currentProblems[p.playerID] = generateProblem(race.topic);
    });

    await updateDoc(doc(db, 'races', raceId), {
      status: 'active',
      currentProblems: currentProblems,
      positions: initialPositions,
      scores: initialScores,
      finishedPlayers: [],
      startTime: Date.now()
    });
  };

  if (!race) {
    return <div className="page-container text-center"><h2 className="gradient-text">Loading Lobby...</h2></div>;
  }

  return (
    <div className="page-container animate-slide-up">
      <div className="glass-card">
        <div className="flex justify-between items-center mb-4">
          <h1 className="gradient-text">Waiting Room</h1>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '20px' }}>
            Topic: <strong>{race.topic}</strong>
          </div>
        </div>

        <p className="text-center text-muted">Waiting for players to join... ({race.players?.length || 0}/5)</p>

        <div className="player-list">
          {race.players?.map((player) => (
            <div key={player.playerID} className="player-card">
              <div 
                style={{ 
                  width: '64px', height: '64px', margin: '0 auto 10px', 
                  borderRadius: '50%', background: 'rgba(255,255,255,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                {player.vehicleType === 'bike' ? 
                  <Bike size={32} color={player.color} /> : 
                  <Car size={32} color={player.color} />
                }
              </div>
              <h3 style={{ margin: 0 }}>{player.name}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{player.playerID}</p>
            </div>
          ))}
        </div>

        {race.players?.length === 0 && (
          <div className="text-center mt-4 text-muted" style={{ padding: '40px' }}>
            No players have joined yet. Share the Player IDs!
          </div>
        )}

        {isAdmin && (
          <div className="mt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px', textAlign: 'center' }}>
            <button 
              className="btn btn-primary" 
              style={{ maxWidth: '300px', margin: '0 auto' }}
              onClick={startRace}
              disabled={!race.players || race.players.length === 0}
            >
              <Play size={20} /> Start Race Now
            </button>
            {(!race.players || race.players.length === 0) && (
              <p style={{ marginTop: '10px', fontSize: '0.8rem', color: 'var(--warning)' }}>Waiting for at least 1 player to start.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Lobby;
