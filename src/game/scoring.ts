export function calcStars(creaturesUsed: number, par: number): 1 | 2 | 3 {
  if (creaturesUsed <= par) return 3;
  if (creaturesUsed === par + 1) return 2;
  return 1;
}
