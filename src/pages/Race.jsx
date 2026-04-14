import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { doc, onSnapshot, updateDoc, arrayUnion } from 'firebase/firestore';
import { Car, Bike, Trophy } from 'lucide-react';
import { generateProblem } from '../utils/mathLogic';
import confetti from 'canvas-confetti';

const TRACK_LENGTH = 10; // Number of correct answers to win

const Race = () => {
  const { raceId } = useParams();
  const navigate = useNavigate();
  const [race, setRace] = useState(null);
  const [answer, setAnswer] = useState('');
  const [currentPlayerID, setCurrentPlayerID] = useState('');
  const [showCelebration, setShowCelebration] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const pid = localStorage.getItem('currentPlayerID');
    if (pid) setCurrentPlayerID(pid);

    const unsub = onSnapshot(doc(db, 'races', raceId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setRace(data);

        // Check if race is finished
        if (data.status === 'finished') {
          triggerConfetti();
          setShowCelebration(true);
        } else if (data.status === 'active') {
          // Check if this player finished or if we have enough finished players
          const finished = data.finishedPlayers || [];
          const totalPlayers = data.players?.length || 0;
          
          if (finished.length === 3 || (totalPlayers > 0 && finished.length === totalPlayers)) {
            // End race
            if (data.status !== 'finished') {
              updateDoc(doc(db, 'races', raceId), { status: 'finished' });
            }
          }
        }
      }
    });

    return () => unsub();
  }, [raceId]);

  useEffect(() => {
    if (!race || race.status !== 'active' || !race.startTime || !race.duration) return;
    
    const durationMs = race.duration * 60 * 1000;
    const interval = setInterval(() => {
      const elapsed = Date.now() - race.startTime;
      const remaining = durationMs - elapsed;
      
      if (remaining <= 0) {
        clearInterval(interval);
        setTimeLeft(0);
        if (race.status !== 'finished') {
          updateDoc(doc(db, 'races', raceId), { status: 'finished' });
        }
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [race?.status, race?.startTime, race?.duration, raceId]);

  const formatTime = (ms) => {
    if (ms === null) return '--:--';
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const triggerConfetti = () => {
    const duration = 5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

    const randomInRange = (min, max) => Math.random() * (max - min) + min;

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
      confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
    }, 250);
  };

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    if (!race || !currentPlayerID || showCelebration) return;

    const isCorrect = Number(answer) === race.currentProblems?.[currentPlayerID]?.answer;
    setAnswer(''); // Clear immediately for UX
    inputRef.current?.focus();

    if (isCorrect) {
      // Advance this player
      const myPos = (race.positions?.[currentPlayerID] || 0) + 1;
      const finishedList = race.finishedPlayers || [];
      
      let updatePayload = {
        [`positions.${currentPlayerID}`]: myPos,
        [`scores.${currentPlayerID}`]: (race.scores?.[currentPlayerID] || 0) + 10,
        [`currentProblems.${currentPlayerID}`]: generateProblem(race.topic)
      };

      // Check if crossing finish line
      if (myPos >= TRACK_LENGTH && !finishedList.find(p => p.playerID === currentPlayerID)) {
        // Find player obj
        const pObj = race.players.find(p => p.playerID === currentPlayerID);
        if (pObj) {
          updatePayload.finishedPlayers = arrayUnion(pObj);
        }
      }

      await updateDoc(doc(db, 'races', raceId), updatePayload);
    } else {
      // Wrong answer visually could shake, but just stay stationary for now
    }
  };

  const handleSkip = async () => {
    if (!race || !currentPlayerID || showCelebration || race.gaveUp?.[currentPlayerID]) return;
    
    // Generate new problem for just this player
    await updateDoc(doc(db, 'races', raceId), {
      [`currentProblems.${currentPlayerID}`]: generateProblem(race.topic)
    });
    inputRef.current?.focus();
  };

  const handleGiveUp = async () => {
    if (!race || !currentPlayerID || showCelebration || race.gaveUp?.[currentPlayerID]) return;
    
    // Mark as gave up
    await updateDoc(doc(db, 'races', raceId), {
      [`gaveUp.${currentPlayerID}`]: true
    });
  };

  if (!race) return <div className="page-container text-center"><h2 className="gradient-text">Loading Race...</h2></div>;

  const isPlayer = !!currentPlayerID && race.players?.some(p => p.playerID === currentPlayerID);

  return (
    <div className="page-container" style={{ paddingBottom: '100px' }}>
      <div className="flex justify-between items-center mb-4">
        <h1 className="gradient-text m-0">Math Racer: {race.topic}</h1>
        {race.duration && (
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: timeLeft !== null && timeLeft <= 10000 ? 'var(--error)' : 'var(--text-main)', background: 'rgba(255,255,255,0.1)', padding: '5px 15px', borderRadius: '12px' }}>
            {formatTime(timeLeft)}
          </div>
        )}
      </div>
      
      <div className="race-container">
        {race.players?.map(player => {
          const pos = race.positions?.[player.playerID] || 0;
          const percentage = Math.min((pos / TRACK_LENGTH) * 100, 100);
          
          const isGaveUp = race.gaveUp?.[player.playerID];
          return (
            <div key={player.playerID} className="track" style={{ opacity: isGaveUp ? 0.4 : 1 }}>
              <div className="finish-line" />
              <div 
                className="vehicle" 
                style={{ left: `calc(${percentage}% + 20px - ${percentage * 0.8}px)`, filter: isGaveUp ? 'grayscale(100%)' : 'none' }} 
              >
                <div className="vehicle-name">{player.name}</div>
                <div className="vehicle-icon">
                  {player.vehicleType === 'bike' ? 
                    <Bike size={40} color={player.color} /> : 
                    <Car size={40} color={player.color} />
                  }
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isPlayer && !showCelebration && !race.gaveUp?.[currentPlayerID] && (
        <div className="math-problem-box animate-slide-up">
          <div className="problem-text">
            {race.currentProblems?.[currentPlayerID]?.question || 'Wait...'}
          </div>
          <form onSubmit={handleAnswerSubmit}>
            <input
              ref={inputRef}
              type="number"
              className="base-input answer-input"
              autoFocus
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              placeholder="?"
            />
            <button type="submit" style={{ display: 'none' }}>Submit</button>
          </form>
          <div className="flex justify-between items-center mt-4" style={{ gap: '10px' }}>
            <button type="button" onClick={handleGiveUp} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '0.9rem', borderColor: 'var(--error)', color: 'var(--error)' }}>
              Give Up
            </button>
            <p className="text-muted m-0 text-center flex-1">Press Enter to submit</p>
            <button type="button" onClick={handleSkip} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '0.9rem' }}>
              Skip Question
            </button>
          </div>
        </div>
      )}

      {!isPlayer && !showCelebration && (
        <div className="text-center mt-4 text-muted">
           <Trophy size={48} className="mx-auto mb-2 opacity-50" />
           <p>Spectator Mode / Admin View</p>
        </div>
      )}

      {isPlayer && !showCelebration && race.gaveUp?.[currentPlayerID] && (
        <div className="text-center mt-4">
           <h3 style={{ color: 'var(--error)' }}>You gave up!</h3>
           <p className="text-muted">Watching the rest of the players finish...</p>
        </div>
      )}

      {showCelebration && (
        <div className="celebration-overlay">
          <div className="text-center" style={{ width: '100%', maxWidth: '800px' }}>
            <h1 className="gradient-text text-center mb-4" style={{ fontSize: '4rem', textTransform: 'uppercase', marginBottom: '40px' }}>
              Race Finished!
            </h1>
            
            <div className="podium">
              {/* 2nd Place */}
              {race.finishedPlayers?.[1] && (
                <div className="podium-place place-2 animate-slide-up" style={{ animationDelay: '0.4s' }}>
                  <div className="podium-name">{race.finishedPlayers[1].name}</div>
                  <div className="podium-step">2nd</div>
                </div>
              )}
              
              {/* 1st Place */}
              {race.finishedPlayers?.[0] && (
                <div className="podium-place place-1 animate-slide-up" style={{ animationDelay: '0.8s' }}>
                  <Trophy size={48} color="#facc15" style={{ marginBottom: '10px' }} />
                  <div className="podium-name" style={{ color: '#facc15' }}>{race.finishedPlayers[0].name}</div>
                  <div className="podium-step">1st</div>
                </div>
              )}
              
              {/* 3rd Place */}
              {race.finishedPlayers?.[2] && (
                <div className="podium-place place-3 animate-slide-up" style={{ animationDelay: '0s' }}>
                  <div className="podium-name">{race.finishedPlayers[2].name}</div>
                  <div className="podium-step">3rd</div>
                </div>
              )}
            </div>

            {/* Leaderboard for all players */}
            <div className="leaderboard mt-4" style={{ background: 'rgba(0,0,0,0.5)', padding: '20px', borderRadius: '12px', textAlign: 'left' }}>
              <h3 className="mb-4 text-center">Final Results</h3>
              {[...(race.players || [])]
                .sort((a, b) => {
                  const posA = race.positions?.[a.playerID] || 0;
                  const posB = race.positions?.[b.playerID] || 0;
                  return posB - posA; // Highest position first
                })
                .map((player, index) => {
                  const pos = race.positions?.[player.playerID] || 0;
                  const isGaveUp = race.gaveUp?.[player.playerID];
                  return (
                    <div key={player.playerID} className="flex justify-between items-center mb-2" style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                      <div className="flex items-center gap-4">
                        <span style={{ fontWeight: 'bold', width: '30px' }}>#{index + 1}</span>
                        <span>{player.name}</span>
                        {isGaveUp && <span style={{ color: 'var(--error)', fontSize: '0.8rem' }}>(Gave Up)</span>}
                      </div>
                      <div>
                        {pos >= TRACK_LENGTH ? 'Finished' : `${pos}/${TRACK_LENGTH}`}
                      </div>
                    </div>
                  );
              })}
            </div>

            <div className="mt-4" style={{ marginTop: '60px' }}>
              <button className="btn btn-primary" onClick={() => navigate('/')} style={{ maxWidth: '300px', margin: '0 auto' }}>
                Back to Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Race;
