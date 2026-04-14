import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, doc, setDoc, getDocs, updateDoc, onSnapshot } from 'firebase/firestore';
import { Settings, Users, Play, Copy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Admin = () => {
  const [playerName, setPlayerName] = useState('');
  const [generatedId, setGeneratedId] = useState('');
  const [topic, setTopic] = useState('Addition');
  const [duration, setDuration] = useState(3);
  const [activeRace, setActiveRace] = useState(null);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Listen to active race
    const q = collection(db, 'races');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let currentActive = null;
      snapshot.forEach(doc => {
        if (doc.data().status === 'waiting' || doc.data().status === 'active') {
          currentActive = { id: doc.id, ...doc.data() };
        }
      });
      setActiveRace(currentActive);
    });
    return () => unsubscribe();
  }, []);

  const [errorMsg, setErrorMsg] = useState('');

  const generatePlayerId = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!playerName.trim()) {
      setErrorMsg('Please enter a player name first!');
      return;
    }

    // Generate random 5-character alphanumeric ID
    const randomId = Math.random().toString(36).substring(2, 7).toUpperCase();
    
    // Save to Firestore
    try {
      await setDoc(doc(db, 'players', randomId), {
        name: playerName,
        playerID: randomId,
        vehicleType: 'car',
        color: '#3b82f6'
      });
      setGeneratedId(randomId);
      setPlayerName('');
    } catch (error) {
      console.error("Error adding document: ", error);
      setErrorMsg(`Failed to generate ID: ${error.message}`);
    }
  };

  const createRace = async () => {
    try {
      const raceRef = await addDoc(collection(db, 'races'), {
        status: 'waiting',
        topic: topic,
        duration: Number(duration),
        players: [],
        positions: {},
        scores: {},
        createdAt: new Date().toISOString()
      });
      console.log('Created race', raceRef.id);
      navigate(`/lobby/${raceRef.id}`);
    } catch (error) {
      console.error('Error creating race', error);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="admin-container animate-slide-up">
      <div className="glass-card">
        <h1 className="gradient-text mb-4 flex items-center justify-center gap-2">
          <Settings size={28} />
          Admin Panel
        </h1>

        <div className="form-group mt-4">
          <h2 className="mb-4">1. Generate Player ID</h2>
          {errorMsg && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', padding: '12px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center' }}>
              {errorMsg}
            </div>
          )}
          <form onSubmit={generatePlayerId}>
            <div className="form-group">
              <label>Player Name</label>
              <input
                type="text"
                className="base-input"
                placeholder="Enter player name..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-outline mb-4">
              <Users size={20} /> Generate Manual ID
            </button>
          </form>

          {generatedId && (
            <div style={{ background: 'rgba(34, 197, 94, 0.1)', padding: '16px', borderRadius: '8px', border: '1px solid var(--success)', marginBottom: '20px' }}>
              <p style={{ color: 'var(--success)', marginBottom: '8px' }}>Player created successfully!</p>
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '1.5rem', fontWeight: 'bold', letterSpacing: '2px' }}>{generatedId}</span>
                <button onClick={copyToClipboard} style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}>
                  {copied ? 'Copied!' : <Copy size={20} />}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="form-group mt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
          <h2 className="mb-4">2. Manage Race</h2>
          
          {activeRace ? (
            <div className="text-center">
              <p className="mb-4">Race in progress or waiting ({activeRace.status})</p>
              <button 
                className="btn btn-primary"
                onClick={() => navigate(`/lobby/${activeRace.id}`)}
              >
                 Go to Lobby View
              </button>
            </div>
          ) : (
            <div>
              <div className="form-group">
                <label>Select Math Topic</label>
                <select 
                  className="base-input"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option value="Addition">Addition</option>
                  <option value="Subtraction">Subtraction</option>
                  <option value="Multiplication">Multiplication (Hard Mode)</option>
                  <option value="Division">Division (Hard Mode)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Race Duration</label>
                <select 
                  className="base-input"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                >
                  <option value={3}>3 Minutes</option>
                  <option value={5}>5 Minutes</option>
                  <option value={10}>10 Minutes</option>
                  <option value={15}>15 Minutes</option>
                </select>
              </div>
              <button onClick={createRace} className="btn btn-primary">
                <Play size={20} /> Create New Race Session
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admin;
