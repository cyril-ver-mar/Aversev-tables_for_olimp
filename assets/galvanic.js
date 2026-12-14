/* Гальванические элементы: уравнение Нернста, ЭДС, ΔG, K, концентрационные элементы. Ядро без DOM.
   Полуреакции — из памятки (ключи E.*, Eseries.* в data/reference.json); состав взят из названий этих записей. */
(function (root) {
  'use strict';
  var ref = null;
  function setRef(r) { ref = r; }
  // E°(Cr²⁺/Cr): в памятке +0,91 — вероятно опечатка знака; используем −0,91, как в диаграммах Пурбе (данные памятки не меняются)
  function V(k) { var e = ref.values[k]; if (!e) throw new Error('нет значения ' + k); return k === 'Eseries.Cr.2+' ? -Math.abs(e.value) : e.value; }
  function memoNote(k) { return k === 'Eseries.Cr.2+' ? 'в памятке +0,91, вероятно опечатка знака; принято −0,91' : ''; }
  var COUPLES = [{"key": "Eseries.Li.1+", "E": -3.04, "n": 1, "L": [{"c": 1, "f": "Li", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Li", "q": "", "kind": "s"}]}, {"key": "Eseries.Be.2+", "E": -1.85, "n": 2, "L": [{"c": 1, "f": "Be", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Be", "q": "", "kind": "s"}]}, {"key": "Eseries.Tl.1+", "E": -0.34, "n": 1, "L": [{"c": 1, "f": "Tl", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Tl", "q": "", "kind": "s"}]}, {"key": "Eseries.Cu.1+", "E": 0.52, "n": 1, "L": [{"c": 1, "f": "Cu", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Cu", "q": "", "kind": "s"}]}, {"key": "Eseries.Cs.1+", "E": -3.03, "n": 1, "L": [{"c": 1, "f": "Cs", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Cs", "q": "", "kind": "s"}]}, {"key": "Eseries.U.3+", "E": -1.8, "n": 3, "L": [{"c": 1, "f": "U", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "U", "q": "", "kind": "s"}]}, {"key": "Eseries.In.3+", "E": -0.33, "n": 3, "L": [{"c": 1, "f": "In", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "In", "q": "", "kind": "s"}]}, {"key": "Eseries.Tl.3+", "E": 0.72, "n": 3, "L": [{"c": 1, "f": "Tl", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Tl", "q": "", "kind": "s"}]}, {"key": "Eseries.Rb.1+", "E": -2.98, "n": 1, "L": [{"c": 1, "f": "Rb", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Rb", "q": "", "kind": "s"}]}, {"key": "Eseries.Al.3+", "E": -1.68, "n": 3, "L": [{"c": 1, "f": "Al", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Al", "q": "", "kind": "s"}]}, {"key": "Eseries.Co.2+", "E": -0.28, "n": 2, "L": [{"c": 1, "f": "Co", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Co", "q": "", "kind": "s"}]}, {"key": "Eseries.Ag.1+", "E": 0.8, "n": 1, "L": [{"c": 1, "f": "Ag", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Ag", "q": "", "kind": "s"}]}, {"key": "Eseries.K.1+", "E": -2.93, "n": 1, "L": [{"c": 1, "f": "K", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "K", "q": "", "kind": "s"}]}, {"key": "Eseries.Ti.2+", "E": -1.63, "n": 2, "L": [{"c": 1, "f": "Ti", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Ti", "q": "", "kind": "s"}]}, {"key": "Eseries.Ni.2+", "E": -0.23, "n": 2, "L": [{"c": 1, "f": "Ni", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Ni", "q": "", "kind": "s"}]}, {"key": "Eseries.Rh.3+", "E": 0.8, "n": 3, "L": [{"c": 1, "f": "Rh", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Rh", "q": "", "kind": "s"}]}, {"key": "Eseries.Ba.2+", "E": -2.9, "n": 2, "L": [{"c": 1, "f": "Ba", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Ba", "q": "", "kind": "s"}]}, {"key": "Eseries.V.2+", "E": -1.2, "n": 2, "L": [{"c": 1, "f": "V", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "V", "q": "", "kind": "s"}]}, {"key": "Eseries.Sn.2+", "E": -0.14, "n": 2, "L": [{"c": 1, "f": "Sn", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Sn", "q": "", "kind": "s"}]}, {"key": "Eseries.Hg.2+", "E": 0.85, "n": 2, "L": [{"c": 1, "f": "Hg", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Hg", "q": "", "kind": "s"}]}, {"key": "Eseries.Sr.2+", "E": -2.89, "n": 2, "L": [{"c": 1, "f": "Sr", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Sr", "q": "", "kind": "s"}]}, {"key": "Eseries.Mn.2+", "E": -1.19, "n": 2, "L": [{"c": 1, "f": "Mn", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Mn", "q": "", "kind": "s"}]}, {"key": "Eseries.Pb.2+", "E": -0.13, "n": 2, "L": [{"c": 1, "f": "Pb", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Pb", "q": "", "kind": "s"}]}, {"key": "Eseries.Os.2+", "E": 0.85, "n": 2, "L": [{"c": 1, "f": "Os", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Os", "q": "", "kind": "s"}]}, {"key": "Eseries.Ca.2+", "E": -2.87, "n": 2, "L": [{"c": 1, "f": "Ca", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Ca", "q": "", "kind": "s"}]}, {"key": "Eseries.Nb.3+", "E": -1.1, "n": 3, "L": [{"c": 1, "f": "Nb", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Nb", "q": "", "kind": "s"}]}, {"key": "Eseries.Fe.3+", "E": -0.04, "n": 3, "L": [{"c": 1, "f": "Fe", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Fe", "q": "", "kind": "s"}]}, {"key": "Eseries.Cr.2+", "E": 0.91, "n": 2, "L": [{"c": 1, "f": "Cr", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Cr", "q": "", "kind": "s"}]}, {"key": "Eseries.Na.1+", "E": -2.71, "n": 1, "L": [{"c": 1, "f": "Na", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Na", "q": "", "kind": "s"}]}, {"key": "Eseries.Zn.2+", "E": -0.76, "n": 2, "L": [{"c": 1, "f": "Zn", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Zn", "q": "", "kind": "s"}]}, {"key": "Eseries.Ge.2+", "E": 0, "n": 2, "L": [{"c": 1, "f": "Ge", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Ge", "q": "", "kind": "s"}]}, {"key": "Eseries.Pd.2+", "E": 0.99, "n": 2, "L": [{"c": 1, "f": "Pd", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Pd", "q": "", "kind": "s"}]}, {"key": "Eseries.Ce.3+", "E": -2.4, "n": 3, "L": [{"c": 1, "f": "Ce", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Ce", "q": "", "kind": "s"}]}, {"key": "Eseries.Cr.3+", "E": -0.74, "n": 3, "L": [{"c": 1, "f": "Cr", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Cr", "q": "", "kind": "s"}]}, {"key": "Eseries.Bi.3+", "E": 0.21, "n": 3, "L": [{"c": 1, "f": "Bi", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Bi", "q": "", "kind": "s"}]}, {"key": "Eseries.Ir.3+", "E": 1.15, "n": 3, "L": [{"c": 1, "f": "Ir", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Ir", "q": "", "kind": "s"}]}, {"key": "Eseries.Mg.2+", "E": -2.37, "n": 2, "L": [{"c": 1, "f": "Mg", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Mg", "q": "", "kind": "s"}]}, {"key": "Eseries.Ga.3+", "E": -0.56, "n": 3, "L": [{"c": 1, "f": "Ga", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Ga", "q": "", "kind": "s"}]}, {"key": "Eseries.Co.3+", "E": 0.33, "n": 3, "L": [{"c": 1, "f": "Co", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Co", "q": "", "kind": "s"}]}, {"key": "Eseries.Pt.2+", "E": 1.2, "n": 2, "L": [{"c": 1, "f": "Pt", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Pt", "q": "", "kind": "s"}]}, {"key": "Eseries.Y.3+", "E": -2.37, "n": 3, "L": [{"c": 1, "f": "Y", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Y", "q": "", "kind": "s"}]}, {"key": "Eseries.Fe.2+", "E": -0.44, "n": 2, "L": [{"c": 1, "f": "Fe", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Fe", "q": "", "kind": "s"}]}, {"key": "Eseries.Cu.2+", "E": 0.34, "n": 2, "L": [{"c": 1, "f": "Cu", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Cu", "q": "", "kind": "s"}]}, {"key": "Eseries.Au.1+", "E": 1.5, "n": 1, "L": [{"c": 1, "f": "Au", "q": "+1", "kind": "aq"}], "R": [{"c": 1, "f": "Au", "q": "", "kind": "s"}]}, {"key": "Eseries.Sc.3+", "E": -2.1, "n": 3, "L": [{"c": 1, "f": "Sc", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Sc", "q": "", "kind": "s"}]}, {"key": "Eseries.Cd.2+", "E": -0.4, "n": 2, "L": [{"c": 1, "f": "Cd", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Cd", "q": "", "kind": "s"}]}, {"key": "Eseries.Ru.2+", "E": 0.45, "n": 2, "L": [{"c": 1, "f": "Ru", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Ru", "q": "", "kind": "s"}]}, {"key": "Eseries.Th.4+", "E": 1.9, "n": 4, "L": [{"c": 1, "f": "Th", "q": "+4", "kind": "aq"}], "R": [{"c": 1, "f": "Th", "q": "", "kind": "s"}]}, {"key": "E.01", "E": 2.87, "n": 2, "L": [{"c": 1, "f": "F2", "q": "", "kind": "g"}], "R": [{"c": 2, "f": "F", "q": "-1", "kind": "aq"}]}, {"key": "E.21", "E": 0.56, "n": 2, "L": [{"c": 1, "f": "H3AsO4", "q": "", "kind": "aq"}, {"c": 2, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "H3AsO3", "q": "", "kind": "aq"}, {"c": 1, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.02", "E": 2.07, "n": 2, "L": [{"c": 1, "f": "O3", "q": "", "kind": "g"}, {"c": 2, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "O2", "q": "", "kind": "g"}, {"c": 1, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.22", "E": 0.56, "n": 1, "L": [{"c": 1, "f": "MnO4", "q": "-1", "kind": "aq"}], "R": [{"c": 1, "f": "MnO4", "q": "-2", "kind": "aq"}]}, {"key": "E.03", "E": 2.01, "n": 2, "L": [{"c": 1, "f": "S2O8", "q": "-2", "kind": "aq"}], "R": [{"c": 2, "f": "SO4", "q": "-2", "kind": "aq"}]}, {"key": "E.23", "E": 0.54, "n": 2, "L": [{"c": 1, "f": "I2", "q": "", "kind": "l"}], "R": [{"c": 2, "f": "I", "q": "-1", "kind": "aq"}]}, {"key": "E.04", "E": 1.78, "n": 2, "L": [{"c": 1, "f": "H2O2", "q": "", "kind": "aq"}, {"c": 2, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.24", "E": 0.59, "n": 3, "L": [{"c": 1, "f": "MnO4", "q": "-1", "kind": "aq"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "MnO2", "q": "", "kind": "s"}, {"c": 4, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.05", "E": 1.51, "n": 5, "L": [{"c": 1, "f": "MnO4", "q": "-1", "kind": "aq"}, {"c": 8, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "Mn", "q": "+2", "kind": "aq"}, {"c": 4, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.25", "E": 0.4, "n": 4, "L": [{"c": 1, "f": "O2", "q": "", "kind": "g"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 4, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.06", "E": 1.46, "n": 2, "L": [{"c": 1, "f": "PbO2", "q": "", "kind": "s"}, {"c": 4, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "Pb", "q": "+2", "kind": "aq"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.26", "E": 0.36, "n": 8, "L": [{"c": 1, "f": "SO4", "q": "-2", "kind": "aq"}, {"c": 8, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "S", "q": "", "kind": "s"}, {"c": 4, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.07", "E": 1.36, "n": 2, "L": [{"c": 1, "f": "Cl2", "q": "", "kind": "g"}], "R": [{"c": 2, "f": "Cl", "q": "-1", "kind": "aq"}]}, {"key": "E.27", "E": 0.3, "n": 8, "L": [{"c": 1, "f": "SO4", "q": "-2", "kind": "aq"}, {"c": 10, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "H2S", "q": "", "kind": "aq"}, {"c": 4, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.08", "E": 1.33, "n": 6, "L": [{"c": 1, "f": "Cr2O7", "q": "-2", "kind": "aq"}, {"c": 14, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 2, "f": "Cr", "q": "+3", "kind": "aq"}, {"c": 7, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.28", "E": 0.17, "n": 2, "L": [{"c": 1, "f": "SO4", "q": "-2", "kind": "aq"}, {"c": 4, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "SO2", "q": "", "kind": "g"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.09", "E": 1.23, "n": 4, "L": [{"c": 1, "f": "O2", "q": "", "kind": "g"}, {"c": 4, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.29", "E": 0.14, "n": 2, "L": [{"c": 1, "f": "S", "q": "", "kind": "s"}, {"c": 2, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "H2S", "q": "", "kind": "aq"}]}, {"key": "E.10", "E": 1.23, "n": 2, "L": [{"c": 1, "f": "MnO2", "q": "", "kind": "s"}, {"c": 4, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "Mn", "q": "+2", "kind": "aq"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.30", "E": 0, "n": 2, "L": [{"c": 2, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "H2", "q": "", "kind": "g"}]}, {"key": "E.11", "E": 1.07, "n": 2, "L": [{"c": 1, "f": "Br2", "q": "", "kind": "l"}], "R": [{"c": 2, "f": "Br", "q": "-1", "kind": "aq"}]}, {"key": "E.31", "E": 0.01, "n": 2, "L": [{"c": 1, "f": "NO3", "q": "-1", "kind": "aq"}, {"c": 1, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "NO2", "q": "-1", "kind": "aq"}, {"c": 2, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.12", "E": 0.96, "n": 3, "L": [{"c": 1, "f": "NO3", "q": "-1", "kind": "aq"}, {"c": 4, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "NO", "q": "", "kind": "g"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.32", "E": 0.09, "n": 2, "L": [{"c": 1, "f": "S4O6", "q": "-2", "kind": "aq"}], "R": [{"c": 2, "f": "S2O3", "q": "-2", "kind": "aq"}]}, {"key": "E.13", "E": 0.94, "n": 2, "L": [{"c": 1, "f": "NO3", "q": "-1", "kind": "aq"}, {"c": 3, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "HNO2", "q": "", "kind": "aq"}, {"c": 1, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.33", "E": 1.03, "n": 4, "L": [{"c": 1, "f": "N2O4", "q": "", "kind": "g"}, {"c": 4, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 2, "f": "NO", "q": "", "kind": "g"}, {"c": 2, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.14", "E": 0.92, "n": 2, "L": [{"c": 2, "f": "Hg", "q": "+2", "kind": "aq"}], "R": [{"c": 1, "f": "Hg2", "q": "+2", "kind": "aq"}]}, {"key": "E.34", "E": 0.99, "n": 1, "L": [{"c": 1, "f": "HNO2", "q": "", "kind": "aq"}, {"c": 1, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "NO", "q": "", "kind": "g"}, {"c": 1, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.15", "E": 0.89, "n": 2, "L": [{"c": 1, "f": "ClO", "q": "-1", "kind": "aq"}, {"c": 1, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "Cl", "q": "-1", "kind": "aq"}, {"c": 2, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.35", "E": 1.44, "n": 6, "L": [{"c": 1, "f": "BrO3", "q": "-1", "kind": "aq"}, {"c": 6, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "Br", "q": "-1", "kind": "aq"}, {"c": 3, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.16", "E": 0.88, "n": 2, "L": [{"c": 1, "f": "H2O2", "q": "", "kind": "aq"}], "R": [{"c": 2, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.36", "E": 1.09, "n": 6, "L": [{"c": 1, "f": "IO3", "q": "-1", "kind": "aq"}, {"c": 6, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "I", "q": "-1", "kind": "aq"}, {"c": 3, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.17", "E": 0.88, "n": 8, "L": [{"c": 1, "f": "NO3", "q": "-1", "kind": "aq"}, {"c": 10, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "NH4", "q": "+1", "kind": "aq"}, {"c": 3, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.37", "E": 1.39, "n": 8, "L": [{"c": 1, "f": "ClO4", "q": "-1", "kind": "aq"}, {"c": 8, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "Cl", "q": "-1", "kind": "aq"}, {"c": 4, "f": "H2O", "q": "", "kind": "W"}]}, {"key": "E.18", "E": 0.77, "n": 1, "L": [{"c": 1, "f": "Fe", "q": "+3", "kind": "aq"}], "R": [{"c": 1, "f": "Fe", "q": "+2", "kind": "aq"}]}, {"key": "E.38", "E": -0.13, "n": 3, "L": [{"c": 1, "f": "CrO4", "q": "-2", "kind": "aq"}, {"c": 4, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "Cr(OH)3", "q": "", "kind": "s"}, {"c": 5, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.19", "E": 0.68, "n": 2, "L": [{"c": 1, "f": "O2", "q": "", "kind": "g"}, {"c": 2, "f": "H", "q": "+1", "kind": "H"}], "R": [{"c": 1, "f": "H2O2", "q": "", "kind": "aq"}]}, {"key": "E.39", "E": -0.66, "n": 4, "L": [{"c": 1, "f": "SO3", "q": "-2", "kind": "aq"}, {"c": 3, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "S", "q": "", "kind": "s"}, {"c": 6, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.20", "E": 0.62, "n": 6, "L": [{"c": 1, "f": "ClO3", "q": "-1", "kind": "aq"}, {"c": 3, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "Cl", "q": "-1", "kind": "aq"}, {"c": 6, "f": "OH", "q": "-1", "kind": "OH"}]}, {"key": "E.40", "E": -0.83, "n": 2, "L": [{"c": 2, "f": "H2O", "q": "", "kind": "W"}], "R": [{"c": 1, "f": "H2", "q": "", "kind": "g"}, {"c": 2, "f": "OH", "q": "-1", "kind": "OH"}]}];
  var SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function uni(s) { return String(s).replace(/\d/g, function (d) { return SUBS[+d]; }); }
  function charge(q) { if (!q) return ''; var n = q.slice(1), sg = q[0] === '+' ? '⁺' : '⁻'; return (n === '1' ? '' : n.replace(/\d/g, function (d) { return SUPS[+d]; })) + sg; }
  function label(t) { if (t.kind === 'H') return 'H⁺'; if (t.kind === 'OH') return 'OH⁻'; return uni(t.f) + charge(t.q); }
  function couples() {
    return COUPLES.filter(function (c) { return ref.values[c.key]; }).map(function (c) { return { key: c.key, E: V(c.key), n: c.n, text: eqText(c), name: ref.values[c.key].name }; })
      .sort(function (a, b) { return b.E - a.E; });
  }
  function couple(key) { for (var i = 0; i < COUPLES.length; i++) if (COUPLES[i].key === key) return COUPLES[i]; throw new Error('нет пары ' + key); }
  function sideText(side) { return side.map(function (t) { return (t.c > 1 ? t.c : '') + label(t); }).join(' + '); }
  function eqText(c) { return sideText(c.L) + ' + ' + (c.n > 1 ? c.n : '') + 'e⁻ ⇄ ' + sideText(c.R); }
  // частицы, активности которых задаёт пользователь
  function species(key) {
    var c = couple(key), out = [], seen = {};
    c.L.concat(c.R).forEach(function (t) {
      if (t.kind === 'W' || t.kind === 's' || t.kind === 'l') return;
      var id = t.kind === 'H' || t.kind === 'OH' ? 'pH' : t.f + t.q;
      if (seen[id]) return; seen[id] = 1;
      out.push({ id: id, kind: t.kind === 'H' || t.kind === 'OH' ? 'pH' : t.kind, label: t.kind === 'H' || t.kind === 'OH' ? 'pH' : label(t) });
    });
    return out;
  }
  function act(t, a, pH) {
    if (t.kind === 'W' || t.kind === 's' || t.kind === 'l') return 1;
    if (t.kind === 'H') return Math.pow(10, -pH);
    if (t.kind === 'OH') return V('const.Kw') / Math.pow(10, -pH);
    var v = a[t.f + t.q]; return v > 0 ? v : 1;
  }
  function RT(T) { return V('const.R') * T; }
  function F() { return V('const.F'); }
  // условия: {a:{id: value}, pH, T (K)}
  function half(key, cond) {
    cond = cond || {};
    var c = couple(key), T = cond.T || 298.15, pH = cond.pH == null ? 0 : cond.pH, a = cond.a || {};
    var lgQ = 0, num = [], den = [];
    c.R.forEach(function (t) { var x = act(t, a, pH); lgQ += t.c * Math.log10(x); if (t.kind !== 'W' && t.kind !== 's' && t.kind !== 'l') num.push({ t: t, x: x }); });
    c.L.forEach(function (t) { var x = act(t, a, pH); lgQ -= t.c * Math.log10(x); if (t.kind !== 'W' && t.kind !== 's' && t.kind !== 'l') den.push({ t: t, x: x }); });
    var E0 = V(key), slope = RT(T) * Math.LN10 / (c.n * F());
    function term(p) { return (p.t.c > 1 ? p.t.c : '') + (p.t.kind === 'g' ? 'p(' + label(p.t) + ')' : '[' + label(p.t) + ']') + (p.t.c > 1 ? '^' + p.t.c : ''); }
    return { key: key, E0: E0, n: c.n, lgQ: lgQ, E: E0 - slope * lgQ, slope: slope, T: T,
      Q: (num.length ? num.map(term).join('·') : '1') + ' / ' + (den.length ? den.map(term).join('·') : '1'), eq: eqText(c) };
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function lcm(a, b) { return a * b / gcd(a, b); }
  // суммарное уравнение: катод × k1 + анод (обратно) × k2
  function overall(cath, anod, k1, k2) {
    var map = {}, order = [];
    function add(side, k, sign) { side.forEach(function (t) { var id = t.kind + t.f + t.q; if (!map[id]) { map[id] = { t: t, n: 0 }; order.push(id); } map[id].n += sign * k * t.c; }); }
    add(cath.L, k1, 1); add(cath.R, k1, -1); add(anod.R, k2, 1); add(anod.L, k2, -1);
    var L = [], R = [];
    order.forEach(function (id) { var m = map[id]; if (m.n > 0) L.push((m.n > 1 ? m.n : '') + label(m.t)); else if (m.n < 0) R.push((-m.n > 1 ? -m.n : '') + label(m.t)); });
    return L.join(' + ') + ' → ' + R.join(' + ');
  }
  // A и B — {key, a, pH}; общий T
  function cell(A, B, T) {
    T = T || 298.15;
    var hA = half(A.key, { a: A.a, pH: A.pH, T: T }), hB = half(B.key, { a: B.a, pH: B.pH, T: T });
    var cIsA = hA.E >= hB.E, hc = cIsA ? hA : hB, ha = cIsA ? hB : hA;
    var N = lcm(hc.n, ha.n), k1 = N / hc.n, k2 = N / ha.n;
    var emf = hc.E - ha.E, emf0 = hc.E0 - ha.E0;
    var dG = -N * F() * emf / 1000, dG0 = -N * F() * emf0 / 1000;
    var lgK = N * F() * emf0 / (RT(T) * Math.LN10);
    var cc = couple(hc.key), ca = couple(ha.key);
    return { cath: hc, anod: ha, cathIsA: cIsA, n: N, k1: k1, k2: k2, emf: emf, emf0: emf0, dG: dG, dG0: dG0, lgK: lgK, T: T,
      eq: overall(cc, ca, k1, k2), eqRev: overall(ca, cc, N / ca.n, N / cc.n),
      scheme: scheme(ca, ha, cc, hc) };
  }
  function electrodeText(c, h, cond) { return ''; }
  function scheme(ca, ha, cc, hc) {
    // запись элемента: анод слева
    function part(c, right) {
      var all = c.L.concat(c.R);
      var solid = all.filter(function (t) { return t.kind === 's' || t.kind === 'l'; }).map(label);
      var ions = all.filter(function (t) { return t.kind !== 's' && t.kind !== 'l' && t.kind !== 'W'; }).map(label).filter(function (x, i, a) { return a.indexOf(x) === i; });
      var el = solid.length ? solid.join(', ') : 'Pt';
      if (!right) return el + ' | ' + ions.join(', ');
      return ions.join(', ') + ' | ' + el;
    }
    return part(ca, false) + ' || ' + part(cc, true);
  }
  // концентрационный элемент: одна пара, активности a1 (левый электрод) и a2 (правый). ЭДС = |E2 − E1|
  function conc(key, a1, a2, T, pH) {
    T = T || 298.15;
    var c = couple(key), sp = species(key).filter(function (s) { return s.kind !== 'pH'; });
    function mk(vals) { var a = {}; sp.forEach(function (s) { a[s.id] = vals[s.id] == null ? 1 : vals[s.id]; }); return a; }
    var h1 = half(key, { a: mk(a1), pH: pH, T: T }), h2 = half(key, { a: mk(a2), pH: pH, T: T });
    var emf = Math.abs(h2.E - h1.E);
    return { h1: h1, h2: h2, emf: emf, n: c.n, right: h2.E >= h1.E ? 2 : 1, species: sp, lgK: 0 };
  }
  var api = { setRef: setRef, V: V, memoNote: memoNote, couples: couples, couple: couple, species: species, half: half, cell: cell, conc: conc, label: label };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OlGalv = api;
})(typeof window !== 'undefined' ? window : this);
var root0 = (typeof module !== 'undefined' && module.exports) ? module.exports : window.OlGalv;
function mathHtml(t) {
  function grp(x, i) { var d = 0, j = i; for (; j < x.length; j++) { if (x[j] === '{') d++; else if (x[j] === '}') { d--; if (!d) break; } } return [x.slice(i + 1, j), j + 1]; }
  function arg(x, i) { if (x[i] === '{') return grp(x, i); return [x[i] || '', i + 1]; }
  function conv(x) {
    var o = '', i = 0;
    while (i < x.length) {
      var c = x[i];
      if (c === '\\') {
        var m = /^\\([a-zA-Z]+|[,;! %])/.exec(x.slice(i)); if (!m) { o += c; i++; continue; }
        var cmd = m[1]; i += m[0].length;
        if (cmd === 'frac') { var A = arg(x, i), B = arg(x, A[1]); o += '<span class="fr"><span>' + conv(A[0]) + '</span><span>' + conv(B[0]) + '</span></span>'; i = B[1]; }
        else if (cmd === 'sqrt') { var Rt = arg(x, i); o += '<span class="sq">√<span class="sqb">' + conv(Rt[0]) + '</span></span>'; i = Rt[1]; }
        else if (cmd === 'text' || cmd === 'mathrm') { var T = arg(x, i); o += html(T[0]); i = T[1]; }
        else if (cmd === 'bar') { var Bb = arg(x, i); o += '<span class="ov">' + conv(Bb[0]) + '</span>'; i = Bb[1]; }
        else { o += { cdot: '·', times: '×', pm: '±', sum: 'Σ', mu: 'μ', alpha: 'α', beta: 'β', tau: 'τ', Delta: 'Δ', delta: 'δ', rightarrow: '→', leftrightarrow: '⇌', Rightarrow: '⇒', approx: '≈', ln: 'ln', lg: 'lg', exp: 'exp', ldots: '…', dots: '…', quad: '\u2002\u2002', qquad: '\u2002\u2002\u2002\u2002', left: '', right: '', ',': ',', ';': ' ', ' ': ' ', '!': '', '%': '%' }[cmd] || html(cmd); }
        continue;
      }
      if (c === '^' || c === '_') { var g = arg(x, i + 1); o += (c === '^' ? '<sup>' : '<sub>') + conv(g[0]) + (c === '^' ? '</sup>' : '</sub>'); i = g[1]; continue; }
      if (c === '{' || c === '}') { i++; continue; }
      if (c === '-') { o += '−'; i++; continue; }
      o += html(c); i++;
    }
    return o;
  }
  return conv(t);
}
function inline(t) {
  var parts = String(t).replace(/\$\$/g, '$').split(/(\$[^$]*\$)/), o = '';
  parts.forEach(function (p) {
    if (p.length > 1 && p[0] === '$' && p[p.length - 1] === '$') { o += '<span class="mth">' + mathHtml(p.slice(1, -1)) + '</span>'; return; }
    o += html(p).replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  });
  return o;
}
function mdToHtml(src) {
  var L = String(src).replace(/\r/g, '').split('\n'), o = '', i = 0, para = [];
  function flush() { if (para.length) { o += '<p>' + inline(para.join(' ')) + '</p>'; para = []; } }
  var cells = function (l) { return l.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); };
  while (i < L.length) {
    var l = L[i], m;
    if (!l.trim()) { flush(); i++; continue; }
    if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) { flush(); var lv = m[1].length + 1; o += '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'; i++; continue; }
    if (/^\s*\|/.test(l) && i + 1 < L.length && /^\s*\|?\s*:?-+/.test(L[i + 1])) {
      flush(); var hd = cells(l.trim()); i += 2; var rows = [];
      while (i < L.length && /^\s*\|/.test(L[i])) { rows.push(cells(L[i].trim())); i++; }
      o += '<div class="tw"><table class="dt"><tr>' + hd.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c, k) { return (k === 0 ? '<th>' : '<td>') + inline(c) + (k === 0 ? '</th>' : '</td>'); }).join('') + '</tr>'; }).join('') + '</table></div>'; continue;
    }
    if (/^\s*[-*]\s+/.test(l)) { flush(); o += '<ul>'; while (i < L.length && /^\s*[-*]\s+/.test(L[i])) { o += '<li>' + inline(L[i].replace(/^\s*[-*]\s+/, '')) + '</li>'; i++; } o += '</ul>'; continue; }
    if (/^\s*\d+\.\s+/.test(l)) { flush(); o += '<ol>'; while (i < L.length && /^\s*\d+\.\s+/.test(L[i])) { o += '<li>' + inline(L[i].replace(/^\s*\d+\.\s+/, '')) + '</li>'; i++; } o += '</ol>'; continue; }
    para.push(l.trim()); i++;
  }
  flush(); return o;
}
function html(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

(function () {
  'use strict';
  var G = root0, chart = null, mode = 'cell';
  function $(id) { return document.getElementById(id); }
  function f(x, d) { if (!isFinite(x)) return '—'; return x.toFixed(d).replace('.', ',').replace('-', '−'); }
  function sci(x) {
    if (!isFinite(x)) return '—';
    if (x !== 0 && (Math.abs(x) < 1e-3 || Math.abs(x) >= 1e5)) { var e = Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, e); return f(m, 2) + '·10' + String(e).replace('-', '−').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; }); }
    return f(x, 3);
  }
  function num(id, dflt) { var v = parseFloat(String($(id).value).replace(',', '.')); return isFinite(v) && v > 0 ? v : dflt; }
  function tempK() { return num('T', 25) + 273.15; }
  function esc(s) { return html(s); }

  // ---------- выбор полуреакций ----------
  function fillSelect(sel, filter, cur) {
    var q = (filter || '').toLowerCase().replace(/\s/g, '');
    var list = G.couples().filter(function (c) { return !q || c.text.toLowerCase().replace(/\s/g, '').indexOf(q) >= 0 || c.key.toLowerCase().indexOf(q) >= 0; });
    if (cur && !list.some(function (c) { return c.key === cur; })) { var cc = G.couples().filter(function (c) { return c.key === cur; })[0]; if (cc) list.unshift(cc); }
    sel.innerHTML = list.map(function (c) { return '<option value="' + c.key + '"' + (c.key === cur ? ' selected' : '') + '>' + esc(c.text) + ' (' + f(c.E, 2) + ' В)</option>'; }).join('');
  }
  function speciesInputs(box, key, prefix, concMode) {
    var sp = G.species(key), h = '';
    sp.forEach(function (s) {
      if (s.kind === 'pH' && concMode) return;
      var id = prefix + '_' + s.id.replace(/[^A-Za-z0-9]/g, '_');
      var old = $(id) ? $(id).value : null;
      var lab = s.kind === 'pH' ? 'pH' : s.kind === 'g' ? 'p(' + s.label + '), бар' : '[' + s.label + '], моль/л';
      h += '<div class="kf"><label for="' + id + '">' + esc(lab) + '</label><input id="' + id + '" data-sp="' + esc(s.id) + '" type="text" inputmode="decimal" value="' + (old != null ? esc(old) : (s.kind === 'pH' ? '0' : '1')) + '"></div>';
    });
    box.innerHTML = h || '<p class="hint">Нет частиц с задаваемой активностью.</p>';
  }
  function readCond(box) {
    var a = {}, pH = 0;
    [].forEach.call(box.querySelectorAll('input'), function (inp) {
      var v = parseFloat(String(inp.value).replace(',', '.'));
      if (inp.dataset.sp === 'pH') { pH = isFinite(v) ? v : 0; return; }
      a[inp.dataset.sp] = isFinite(v) && v > 0 ? v : 1;
    });
    return { a: a, pH: pH };
  }

  // ---------- схема ----------
  function sketch(leftLab, rightLab, leftIsAnode, ions) {
    var w = 340, h = 190;
    var s = '<svg viewBox="0 0 ' + w + ' ' + h + '" class="cell" role="img" aria-label="Схема гальванического элемента">';
    s += '<rect x="20" y="60" width="120" height="110" rx="6" fill="#eef3fb" stroke="#7a8aa8"/><rect x="200" y="60" width="120" height="110" rx="6" fill="#eef3fb" stroke="#7a8aa8"/>';
    s += '<rect x="72" y="30" width="10" height="110" fill="#8a8f99"/><rect x="258" y="30" width="10" height="110" fill="#c98a3a"/>';
    s += '<path d="M145 70 h20 v-30 h10 v30 h20 v40 h-50 z" fill="#f7f7f7" stroke="#7a8aa8"/>';
    s += '<line x1="77" y1="30" x2="77" y2="14" stroke="#333"/><line x1="263" y1="30" x2="263" y2="14" stroke="#333"/><line x1="77" y1="14" x2="263" y2="14" stroke="#333"/>';
    var dir = leftIsAnode ? 1 : -1; // электроны во внешней цепи от анода к катоду
    var x1 = dir > 0 ? 120 : 220, x2 = dir > 0 ? 220 : 120;
    s += '<line x1="' + x1 + '" y1="14" x2="' + x2 + '" y2="14" stroke="#c0392b" stroke-width="2.5"/><polygon points="' + x2 + ',14 ' + (x2 - dir * 9) + ',9 ' + (x2 - dir * 9) + ',19" fill="#c0392b"/>';
    s += '<text class="sv-card sv-red" x="170" y="9" text-anchor="middle" font-size="11">e⁻</text>';
    // ионы в мостике
    s += '<text x="170" y="122" text-anchor="middle" font-size="10" class="sv-green">мостик</text>';
    s += '<text x="170" y="134" text-anchor="middle" font-size="10" class="sv-green">анионы ← | → катионы</text>';
    s += '<text class="sv-in" x="77" y="160" text-anchor="middle" font-size="12" font-weight="600">' + esc(leftLab) + '</text>';
    s += '<text class="sv-in" x="263" y="160" text-anchor="middle" font-size="12" font-weight="600">' + esc(rightLab) + '</text>';
    s += '<text class="sv-card ' + (leftIsAnode ? "sv-red" : "sv-blue") + '" x="77" y="182" text-anchor="middle" font-size="11">' + (leftIsAnode ? 'анод (−)' : 'катод (+)') + '</text>';
    s += '<text class="sv-card ' + (!leftIsAnode ? "sv-red" : "sv-blue") + '" x="263" y="182" text-anchor="middle" font-size="11">' + (!leftIsAnode ? 'анод (−)' : 'катод (+)') + '</text>';
    return s + '</svg>';
  }
  function elLabel(key) {
    var c = G.couple(key), all = c.L.concat(c.R);
    var solid = all.filter(function (t) { return t.kind === 's' || t.kind === 'l'; }).map(G.label);
    return solid.length ? solid.join('/') : 'Pt';
  }

  function nernstLine(h, title) {
    return '<li><b>' + title + ':</b> ' + esc(h.eq) + '<br>E° = ' + f(h.E0, 3) + ' В' + (G.memoNote(h.key) ? ' <span class="hint">(' + G.memoNote(h.key) + ')</span>' : '') + ', n = ' + h.n + '. E = E° − (RT / nF)·ln Q = ' + f(h.E0, 3) + ' − ' + f(h.slope, 5) + '·(' + f(h.lgQ, 3) + ') = <b>' + f(h.E, 4) + ' В</b>, где Q = ' + esc(h.Q) + '.</li>';
  }

  // ---------- режим элемента ----------
  var curA = 'Eseries.Zn.2+', curB = 'Eseries.Cu.2+';
  function computeCell() {
    var A = readCond($('spA')), B = readCond($('spB')), T = tempK();
    A.key = $('selA').value; B.key = $('selB').value;
    if (A.key === B.key) { $('res').innerHTML = '<p>Выберите две разные полуреакции (для одинаковых есть режим «Концентрационный»).</p>'; $('sketch').innerHTML = ''; return; }
    var c = G.cell(A, B, T);
    $('sketch').innerHTML = sketch(elLabel(A.key), elLabel(B.key), !c.cathIsA);
    var cathSide = c.cathIsA ? 'A' : 'B', anSide = c.cathIsA ? 'B' : 'A';
    var h = '<p>Схема: <b>' + esc(c.scheme) + '</b></p>';
    h += '<p>Катод (+) — полуреакция ' + cathSide + ', E = <b>' + f(c.cath.E, 4) + ' В</b>; анод (−) — полуреакция ' + anSide + ', E = <b>' + f(c.anod.E, 4) + ' В</b>.</p>';
    h += '<p>ЭДС = E(катод) − E(анод) = <b>' + f(c.emf, 4) + ' В</b>; стандартная ЭДС E° = ' + f(c.emf0, 3) + ' В.</p>';
    h += '<p>Суммарная реакция (самопроизвольная): <b>' + esc(c.eq) + '</b>, n = ' + c.n + 'e⁻.</p>';
    h += '<p>ΔG = −nFE = <b>' + f(c.dG, 1) + ' кДж/моль</b>; ΔG° = ' + f(c.dG0, 1) + ' кДж/моль; lg K = nFE° / (2,303·RT) = ' + f(c.lgK, 2) + ', K = <b>' + sci(Math.pow(10, c.lgK)) + '</b> (при ' + f(T - 273.15, 0) + ' °C).</p>';
    h += '<p>' + (c.emf > 1e-9 ? 'ЭДС > 0: реакция идёт самопроизвольно в записанном направлении.' : c.emf < -1e-9 ? 'ЭДС < 0.' : 'ЭДС = 0: равновесие.') + '</p>';
    h += '<details open><summary>Решение по шагам</summary><ol class="steps">' + nernstLine(c.cath, 'Катод, восстановление') + nernstLine(c.anod, 'Анод, потенциал полуреакции');
    h += '<li>Больший потенциал у полуреакции ' + cathSide + ' — там восстановление (катод), в другой — окисление (анод).</li>';
    h += '<li>Уравниваем электроны: НОК(' + c.cath.n + ', ' + c.anod.n + ') = ' + c.n + '; катод × ' + c.k1 + ', анод × ' + c.k2 + ' (в обратную сторону).</li>';
    h += '<li>ΔG = −nFE = −' + c.n + '·96485·' + f(c.emf, 4) + ' / 1000 = ' + f(c.dG, 1) + ' кДж/моль. K не зависит от концентраций: lg K = nFE°/2,303RT.</li></ol></details>';
    $('res').innerHTML = h;
  }

  // ---------- концентрационный ----------
  var curC = 'Eseries.Ag.1+';
  function concVals(prefix) {
    var a = {};
    [].forEach.call($(prefix).querySelectorAll('input'), function (inp) { var v = parseFloat(String(inp.value).replace(',', '.')); a[inp.dataset.sp] = isFinite(v) && v > 0 ? v : 1; });
    return a;
  }
  function sliderSpecies() {
    var sp = G.species(curC).filter(function (s) { return s.kind !== 'pH'; });
    var sel = $('slideSp'), old = sel.value;
    sel.innerHTML = sp.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.label) + (s.kind === 'g' ? ' (p)' : '') + '</option>'; }).join('');
    if (sp.some(function (s) { return s.id === old; })) sel.value = old;
  }
  function computeConc() {
    var T = tempK(), key = curC;
    var a1 = concVals('spC1'), a2 = concVals('spC2');
    var sp = G.species(key).filter(function (s) { return s.kind !== 'pH'; });
    if (!sp.length) { $('res').innerHTML = '<p>У этой пары нет частиц с задаваемой активностью.</p>'; $('sketch').innerHTML = ''; if (chart) { chart.destroy(); chart = null; } return; }
    var slid = $('slideSp').value || sp[0].id;
    var lg = +$('slide').value; var cv = Math.pow(10, lg);
    var where = $('slideSide').value;
    (where === '1' ? a1 : a2)[slid] = cv;
    $('slideVal').textContent = sci(cv);
    var r = G.conc(key, a1, a2, T, 0);
    $('sketch').innerHTML = sketch(elLabel(key), elLabel(key), r.right === 2);
    var h = '<p>Левый электрод: E₁ = <b>' + f(r.h1.E, 4) + ' В</b>; правый электрод: E₂ = <b>' + f(r.h2.E, 4) + ' В</b>.</p>';
    h += '<p>ЭДС = |E₂ − E₁| = <b>' + f(r.emf, 4) + ' В</b>. Катод — ' + (r.right === 2 ? 'правый' : 'левый') + ' электрод (там потенциал больше). E° = 0, K = 1: процесс идёт до выравнивания концентраций.</p>';
    h += '<details open><summary>Решение по шагам</summary><ol class="steps">' + nernstLine(r.h1, 'Левый электрод') + nernstLine(r.h2, 'Правый электрод') + '<li>ЭДС концентрационного элемента — разность потенциалов двух одинаковых пар при разных активностях.</li></ol></details>';
    $('res').innerHTML = h;
    var pts = [], i;
    for (i = 0; i <= 120; i++) {
      var x = -6 + 6 * i / 120, b1 = Object.assign({}, a1), b2 = Object.assign({}, a2);
      (where === '1' ? b1 : b2)[slid] = Math.pow(10, x);
      pts.push({ x: x, y: G.conc(key, b1, b2, T, 0).emf });
    }
    if (chart) chart.destroy();
    chart = new Chart($('chart'), { type: 'line', data: { datasets: [{ data: pts, borderColor: '#1f4fa8', borderWidth: 2, pointRadius: 0 }, { data: [{ x: lg, y: r.emf }], borderColor: '#c0392b', backgroundColor: '#c0392b', pointRadius: 5, showLine: false }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, parsing: false, scales: { x: { type: 'linear', min: -6, max: 0, title: { display: true, text: 'lg c (или lg p) изменяемой частицы' } }, y: { title: { display: true, text: 'ЭДС, В' }, min: 0 } }, plugins: { legend: { display: false } } } });
  }

  function setMode(m) {
    mode = m;
    $('pan-cell').hidden = m !== 'cell'; $('pan-conc').hidden = m !== 'conc'; $('chartWrap').hidden = m !== 'conc';
    [].forEach.call($('modes').children, function (b) { b.classList.toggle('on', b.dataset.m === m); });
    if (chart && m !== 'conc') { chart.destroy(); chart = null; }
    compute();
  }
  function compute() { if (mode === 'cell') computeCell(); else computeConc(); }

  function init(ref) {
    G.setRef(ref);
    fillSelect($('selA'), '', curA); fillSelect($('selB'), '', curB); fillSelect($('selC'), '', curC);
    speciesInputs($('spA'), curA, 'A'); speciesInputs($('spB'), curB, 'B');
    speciesInputs($('spC1'), curC, 'C1', true); speciesInputs($('spC2'), curC, 'C2', true); sliderSpecies();
    $('qA').oninput = function () { fillSelect($('selA'), $('qA').value, $('selA').value); };
    $('qB').oninput = function () { fillSelect($('selB'), $('qB').value, $('selB').value); };
    $('qC').oninput = function () { fillSelect($('selC'), $('qC').value, $('selC').value); };
    $('selA').onchange = function () { curA = $('selA').value; speciesInputs($('spA'), curA, 'A'); compute(); };
    $('selB').onchange = function () { curB = $('selB').value; speciesInputs($('spB'), curB, 'B'); compute(); };
    $('selC').onchange = function () { curC = $('selC').value; $('spC1').innerHTML = ''; $('spC2').innerHTML = ''; speciesInputs($('spC1'), curC, 'C1', true); speciesInputs($('spC2'), curC, 'C2', true); sliderSpecies(); compute(); };
    $('modes').onclick = function (e) { var b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
    document.querySelector('main').addEventListener('input', function (e) { if (e.target.tagName === 'INPUT' && !/^q[ABC]$/.test(e.target.id)) compute(); });
    document.querySelector('main').addEventListener('change', function (e) { if (e.target.tagName === 'SELECT' && /^slide/.test(e.target.id)) compute(); });
    setMode('cell');
    fetch('content/galvanic-theory.md' + (window.SITE && SITE.ver ? '?v=' + SITE.ver : '')).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { $('theoryBody').innerHTML = mdToHtml(t); }).catch(function () { $('theoryBody').innerHTML = '<p class="hint">Не удалось загрузить теорию.</p>'; });
    if (window.OlTrainer && window.OlTasks) OlTrainer.create({ before: document.getElementById('theory'), gen: function (r) { return OlTasks.galvanic(G, r); } });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      SITE.json('data/reference.json').then(init).catch(function () { $('res').textContent = 'Не удалось загрузить данные.'; });
    });
  }
})();
  if (typeof Chart !== 'undefined' && (window.SITE && SITE.isDark ? SITE.isDark() : typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)) { Chart.defaults.color = '#c9d2e3'; Chart.defaults.borderColor = 'rgba(201,210,227,0.25)'; }
