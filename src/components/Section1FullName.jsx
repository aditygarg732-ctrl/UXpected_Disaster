import { useState } from 'react';
import { motion } from 'framer-motion';
import ChaosLabel from '../utils/ChaosLabel';
import { getChaosFontBySeed, pickRandomFont } from '../utils/chaos';

const SUGGESTED_NAMES = [
  'John.Smith_01',
  'Alex.Morgan_24',
  'Taylor.Reed_88',
  'Jordan.Lee_19',
  'Casey.Patel_42',
];

export default function Section1FullName({ data, onUpdate, onNext, chaosTick, triggerChaos }) {
  const [checks, setChecks] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [btnFont, setBtnFont] = useState('font-impact');

  const fullName = data.fullName || '';
  const isValidName = /[a-zA-Z]{2,}/.test(fullName.trim());
  const headingFont = getChaosFontBySeed(chaosTick);

  const handleInputChange = (e) => {
    triggerChaos();
    setStatusMsg('');
    onUpdate({ fullName: e.target.value });
  };

  const handleCheckAvailability = () => {
    triggerChaos();
    setBtnFont((prev) => pickRandomFont(prev));
    const trimmed = fullName.trim();

    if (!/[a-zA-Z]{2,}/.test(trimmed)) {
      setStatusMsg('Please enter at least 2 alphabetic characters.');
      return;
    }

    const nextChecks = checks + 1;
    setChecks(nextChecks);

    if (nextChecks === 1) {
      setStatusMsg(
        `"${trimmed}" is currently unavailable. Please check again or select an alternative.`
      );
      return;
    }

    if (nextChecks === 2) {
      setStatusMsg(
        `Verification for "${trimmed}" is pending. Please check availability once more.`
      );
      return;
    }

    setStatusMsg(`"${trimmed}" is available for registration.`);
  };

  const handleAdoptSuggestion = (suggestion) => {
    triggerChaos();
    onUpdate({ fullName: suggestion });
    setStatusMsg(`Selected "${suggestion}". This name is available.`);
  };

  return (
    <section
      data-testid="section-fullname"
      className="chaos-section-card border-4 bg-[#FFFF00] p-4 sm:p-5 space-y-4"
    >
      <div className="bg-[#FF00AA] border-4 border-black p-3 shadow-[5px_5px_0_#00FFFF]">
        <h2 className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FFFF00]`}>
          Personal Information
        </h2>
        <p className="font-comic text-xs sm:text-sm text-[#39FF14] font-bold rgb-glitch-soft">
          Enter your full legal name to begin registration.
        </p>
      </div>

      <div className="space-y-2">
        <ChaosLabel htmlFor="full-name-input" chaosTick={chaosTick}>
          Full Name
        </ChaosLabel>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="full-name-input"
            type="text"
            value={fullName}
            onChange={handleInputChange}
            placeholder="Enter your full name"
            className="flex-1 bg-[#00FFFF] text-black placeholder-black/60 font-comic font-bold text-base px-3 py-3 border-4 border-[#FF00AA] focus:outline-none focus:bg-[#39FF14] shadow-[4px_4px_0_#FF6600]"
          />

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleCheckAvailability}
            className={`touch-btn ${btnFont} bg-[#FF00AA] text-[#FFFF00] px-4 py-2 border-3 border-black cursor-pointer text-sm`}
          >
            Check Availability
          </motion.button>
        </div>
      </div>

      {statusMsg && (
        <motion.div
          key={statusMsg}
          initial={{ scale: 0.94 }}
          animate={{ scale: 1 }}
          className="p-2.5 border-3 border-black bg-[#FF6600] text-[#FFFF00] font-impact text-sm rgb-glitch-soft"
        >
          {statusMsg}
        </motion.div>
      )}

      <div className="bg-black border-3 border-[#00FFFF] p-3 space-y-2">
        <p className="font-cursive text-lg text-[#00FFFF] rgb-glitch-soft">
          Suggested Account Names:
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_NAMES.map((item, idx) => (
            <button
              key={item}
              type="button"
              onClick={() => handleAdoptSuggestion(item)}
              className={`touch-btn px-2.5 py-1 text-xs font-bold border-2 border-black cursor-pointer ${
                idx % 2 === 0
                  ? 'bg-[#FF00AA] text-[#FFFF00] font-comic'
                  : 'bg-[#00FFFF] text-black font-impact'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          disabled={!isValidName}
          onClick={onNext}
          data-testid="next-btn"
          className={`touch-btn px-5 py-3 border-4 border-black font-impact text-base sm:text-lg shadow-[5px_5px_0_#FF00AA] ${
            isValidName
              ? 'bg-[#39FF14] text-black hover:bg-[#00FFFF] cursor-pointer'
              : 'bg-[#FF6600]/75 text-[#FFFF00] cursor-not-allowed opacity-80'
          }`}
        >
          Continue
        </motion.button>
      </div>
    </section>
  );
}
