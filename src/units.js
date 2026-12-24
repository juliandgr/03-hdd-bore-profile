export const FT_TO_M = 0.3048;
export const PSI_TO_KPA = 6.89476;

// Conceptual overburden fluid containment factor (psi per ft of cover)
// Educational reference only — real frac-out analysis requires site geotechnical testing.
export const SOIL_PROFILES = {
  sand:  { label: 'Loose Sand',   psiPerFt: 7.5,  color: '#C9AE82', strataColor: '#BFA070' },
  mixed: { label: 'Mixed Clay',   psiPerFt: 11.5, color: '#B06F4A', strataColor: '#A0623F' },
  clay:  { label: 'Stiff Clay',   psiPerFt: 16.0, color: '#8C624D', strataColor: '#7B5440' },
};

export function formatLength(feet, unitSystem, decimals = 1) {
  if (unitSystem === 'si') {
    return `${(feet * FT_TO_M).toFixed(decimals)} m`;
  }
  return `${feet.toFixed(decimals)} ft`;
}

export function formatPressure(psi, unitSystem) {
  if (unitSystem === 'si') {
    return `${Math.round(psi * PSI_TO_KPA)} kPa`;
  }
  return `${Math.round(psi)} psi`;
}
