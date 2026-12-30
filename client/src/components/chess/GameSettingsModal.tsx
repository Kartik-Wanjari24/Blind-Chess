import { useState, useEffect } from 'react';
import { soundService } from '../../services/sound.service';
import { speechSynthesisService } from '../../services/speechSynthesis.service';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface GameSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GameSettingsModal({ isOpen, onClose }: GameSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'audio' | 'accessibility'>('audio');

  const [soundEnabled, setSoundEnabled] = useState(soundService.isEnabled());
  const [soundVolume, setSoundVolume] = useState(soundService.getVolume());

  const [speechEnabled, setSpeechEnabled] = useState(speechSynthesisService.isEnabled());
  const [speechVolume, setSpeechVolume] = useState(speechSynthesisService.getVolume());
  const [speechRate, setSpeechRate] = useState(speechSynthesisService.getRate());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string | null>(speechSynthesisService.getSelectedVoice());

  useEffect(() => {
    setSoundEnabled(soundService.isEnabled());
    setSoundVolume(soundService.getVolume());
    setSpeechEnabled(speechSynthesisService.isEnabled());
    setSpeechVolume(speechSynthesisService.getVolume());
    setSpeechRate(speechSynthesisService.getRate());

    if ('speechSynthesis' in window) {
      const loadVoices = () => {
        const availableVoices = speechSynthesisService.getVoices();
        setVoices(availableVoices);
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [isOpen]);

  const handleToggleSound = () => {
    const newState = !soundEnabled;
    setSoundEnabled(newState);
    soundService.setEnabled(newState);
    if (newState) {
      soundService.playMove();
    }
  };

  const handleSoundVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setSoundVolume(newVol);
    soundService.setVolume(newVol);
  };

  const handleToggleSpeech = () => {
    const newState = !speechEnabled;
    setSpeechEnabled(newState);
    speechSynthesisService.setEnabled(newState);
    if (newState) {
      speechSynthesisService.speak('Speech announcements enabled.');
    }
  };

  const handleSpeechVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setSpeechVolume(newVol);
    speechSynthesisService.setVolume(newVol);
  };

  const handleSpeechRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newRate = parseFloat(e.target.value);
    setSpeechRate(newRate);
    speechSynthesisService.setRate(newRate);
  };

  const handleVoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const voiceName = e.target.value;
    setSelectedVoice(voiceName);
    speechSynthesisService.setSelectedVoice(voiceName);
    speechSynthesisService.speak('Voice selection updated.');
  };

  const handleTestSound = () => {
    soundService.playCapture();
  };

  const handleTestSpeech = () => {
    speechSynthesisService.speak('White knight moves to F3. Your king is in check.', true);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Game Settings">
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex border-b border-border-primary">
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`flex-1 pb-3 text-body-base font-semibold transition-colors border-b-2 ${
              activeTab === 'audio'
                ? 'border-accent-primary text-accent-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            🔊 Audio Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('accessibility')}
            className={`flex-1 pb-3 text-body-base font-semibold transition-colors border-b-2 ${
              activeTab === 'accessibility'
                ? 'border-accent-primary text-accent-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            ♿ Accessibility & Speech
          </button>
        </div>

        {activeTab === 'audio' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-bg-tertiary/50 rounded-lg">
              <div>
                <span className="text-body-base font-medium text-text-primary block">Sound Effects</span>
                <span className="text-body-small text-text-secondary">Play audio cues on moves, captures, and checks</span>
              </div>
              <button
                onClick={handleToggleSound}
                className={`px-4 py-1.5 rounded-lg text-body-small font-semibold transition-colors ${
                  soundEnabled
                    ? 'bg-success/20 text-success border border-success/30 hover:bg-success/30'
                    : 'bg-bg-tertiary text-text-tertiary border border-border-primary hover:text-text-primary'
                }`}
                aria-label={soundEnabled ? 'Disable sound effects' : 'Enable sound effects'}
              >
                {soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {soundEnabled && (
              <div className="space-y-3 p-3 bg-bg-tertiary/30 rounded-lg">
                <div className="flex items-center justify-between text-body-small text-text-secondary">
                  <span>Effects Volume</span>
                  <span>{Math.round(soundVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={soundVolume}
                  onChange={handleSoundVolumeChange}
                  className="w-full accent-accent-primary cursor-pointer"
                  aria-label="Sound effects volume"
                />
                <div className="flex justify-end pt-2">
                  <Button
                    variant="outline"
                    onClick={handleTestSound}
                    className="text-xs py-1 px-3"
                  >
                    Test Sound
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            <div className="flex items-center justify-between p-3 bg-bg-tertiary/50 rounded-lg">
              <div>
                <span className="text-body-base font-medium text-text-primary block">Screen Reader Announcements</span>
                <span className="text-body-small text-text-secondary">Announce moves, checks, and game results aloud</span>
              </div>
              <button
                onClick={handleToggleSpeech}
                className={`px-4 py-1.5 rounded-lg text-body-small font-semibold transition-colors ${
                  speechEnabled
                    ? 'bg-success/20 text-success border border-success/30 hover:bg-success/30'
                    : 'bg-bg-tertiary text-text-tertiary border border-border-primary hover:text-text-primary'
                }`}
                aria-label={speechEnabled ? 'Disable speech announcements' : 'Enable speech announcements'}
              >
                {speechEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {speechEnabled && (
              <div className="space-y-4 p-3 bg-bg-tertiary/30 rounded-lg">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-body-small text-text-secondary">
                    <span>Speech Volume</span>
                    <span>{Math.round(speechVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={speechVolume}
                    onChange={handleSpeechVolumeChange}
                    className="w-full accent-accent-primary cursor-pointer"
                    aria-label="Speech synthesis volume"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-body-small text-text-secondary">
                    <span>Speech Rate</span>
                    <span>{speechRate.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={speechRate}
                    onChange={handleSpeechRateChange}
                    className="w-full accent-accent-primary cursor-pointer"
                    aria-label="Speech announcement rate"
                  />
                </div>

                {voices.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-body-small text-text-secondary block">Voice Selection</label>
                    <select
                      value={selectedVoice || ''}
                      onChange={handleVoiceChange}
                      className="w-full bg-bg-primary border border-border-primary rounded-lg px-3 py-2 text-body-small text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-primary"
                      aria-label="Speech synthesis voice selection"
                    >
                      <option value="">Default Browser Voice</option>
                      {voices.map((voice) => (
                        <option key={voice.name} value={voice.name}>
                          {voice.name} ({voice.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <Button
                    variant="outline"
                    onClick={handleTestSpeech}
                    className="text-xs py-1 px-3"
                  >
                    Test Speech
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-border-primary">
          <Button variant="primary" onClick={onClose}>
            Close Settings
          </Button>
        </div>
      </div>
    </Modal>
  );
}
