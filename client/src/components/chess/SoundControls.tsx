import { useState, useEffect } from 'react';
import { soundService } from '../../services/sound.service';
import { speechSynthesisService } from '../../services/speechSynthesis.service';
import Button from '../ui/Button';

export default function SoundControls() {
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
  }, []);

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
    <div className="bg-bg-secondary border border-border-primary rounded-xl p-4 space-y-4 shadow-lg" aria-label="Audio and accessibility settings">
      <div className="flex items-center justify-between">
        <span className="text-heading-subsection font-semibold text-text-primary flex items-center gap-2">
          🔊 Audio & Accessibility
        </span>
      </div>

      {/* Sound Effects Section */}
      <div className="space-y-3 pt-2 border-t border-border-secondary">
        <div className="flex items-center justify-between">
          <span className="text-body-base font-medium text-text-primary">Sound Effects</span>
          <button
            onClick={handleToggleSound}
            className={`px-3 py-1 rounded text-body-small font-semibold transition-colors ${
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
          <div className="space-y-2 pl-2">
            <div className="flex items-center justify-between text-body-small text-text-secondary">
              <span>Volume</span>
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
            <div className="flex justify-end pt-1">
              <Button
                variant="outline"
                onClick={handleTestSound}
                className="text-xs py-1 px-2"
              >
                Test Sound
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Speech Synthesis Section */}
      <div className="space-y-3 pt-3 border-t border-border-secondary">
        <div className="flex items-center justify-between">
          <span className="text-body-base font-medium text-text-primary">Screen Reader & Speech</span>
          <button
            onClick={handleToggleSpeech}
            className={`px-3 py-1 rounded text-body-small font-semibold transition-colors ${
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
          <div className="space-y-3 pl-2">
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
                  className="w-full bg-bg-primary border border-border-primary rounded px-2 py-1 text-body-small text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-primary"
                  aria-label="Speech synthesis voice selection"
                >
                  <option value="">Default Browser Voice</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <Button
                variant="outline"
                onClick={handleTestSpeech}
                className="text-xs py-1 px-2"
              >
                Test Speech
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
