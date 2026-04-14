import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, arrayUnion } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { Car, Bike } from 'lucide-react';

const Join = () => {
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState('car');
  const [color, setColor] = useState('#3b82f6');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }

    setLoading(true);
    try {
      const generatedPlayerID = Math.random().toString(36).substring(2, 7).toUpperCase();

      const playerRef = doc(db, 'players', generatedPlayerID);
      await setDoc(playerRef, {
        name: name,
        playerID: generatedPlayerID,
        vehicleType: vehicle,
        color: color
      });

      // Find an active/waiting race to join
      const racesSnap = await getDocs(collection(db, 'races'));
      let targetRaceId = null;
      let raceData = null;
      
      racesSnap.forEach(docSnap => {
        const data = docSnap.data();
        if (data.status === 'waiting' || data.status === 'active') {
          targetRaceId = docSnap.id;
          raceData = data;
        }
      });

      if (targetRaceId) {
        // Only join if less than 10 players and they aren't already in
        const currentPlayers = raceData.players || [];
        const isAlreadyIn = currentPlayers.some(p => p.playerID === generatedPlayerID);
        
        if (!isAlreadyIn) {
          if (currentPlayers.length >= 10) {
            setError('This race is already full (max 10 players).');
            setLoading(false);
            return;
          }

          const playerEntry = {
            playerID: generatedPlayerID,
            name: name,
            vehicleType: vehicle,
            color: color
          };

          await updateDoc(doc(db, 'races', targetRaceId), {
            players: arrayUnion(playerEntry)
          });
        }
        
        // Save local session
        localStorage.setItem('currentPlayerID', generatedPlayerID);
        
        // Redirect to lobby or race
        navigate(`/lobby/${targetRaceId}`);
      } else {
        setError('No active session found. Please wait for admin to create one.');
      }
    } catch (err) {
      console.error(err);
      setError(`Something went wrong joining the race: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container animate-slide-up">
      <div className="glass-card">
        <h1 className="gradient-text mb-4 text-center">Shadpers Math Racer</h1>
        <p className="text-center text-muted mb-4">Enter your details to join the race</p>

        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', padding: '12px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleJoin}>
          <div className="form-group">
            <label>Your Name</label>
            <input
              type="text"
              className="base-input"
              placeholder="e.g. Kojo"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
            <div style={{ flex: 1 }}>
              <label>Vehicle Options</label>
              <div className="flex gap-2">
                <div 
                  onClick={() => setVehicle('car')}
                  style={{ 
                    flex: 1, padding: '10px', textAlign: 'center', cursor: 'pointer',
                    background: vehicle === 'car' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.05)',
                    border: vehicle === 'car' ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    borderRadius: '8px', transition: 'all 0.3s'
                  }}
                >
                  <Car size={32} style={{ margin: '0 auto', color: vehicle === 'car' ? 'var(--accent-primary)' : '#fff' }} />
                  <div style={{ fontSize: '0.8rem', marginTop: '5px' }}>Car</div>
                </div>
                <div 
                  onClick={() => setVehicle('bike')}
                  style={{ 
                    flex: 1, padding: '10px', textAlign: 'center', cursor: 'pointer',
                    background: vehicle === 'bike' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.05)',
                    border: vehicle === 'bike' ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    borderRadius: '8px', transition: 'all 0.3s'
                  }}
                >
                  <Bike size={32} style={{ margin: '0 auto', color: vehicle === 'bike' ? 'var(--accent-primary)' : '#fff' }} />
                  <div style={{ fontSize: '0.8rem', marginTop: '5px' }}>Bike</div>
                </div>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <label>Color Options</label>
              <input
                type="color"
                className="base-input"
                style={{ padding: '4px', height: '80px', cursor: 'pointer' }}
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary mt-4" disabled={loading}>
            {loading ? 'Joining...' : 'Ready to Race'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Join;
