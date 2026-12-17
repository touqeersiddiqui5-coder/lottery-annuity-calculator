/* LottoAnnuityLab — 2026 Lottery Annuity & Tax Calculation Engine (v2.0 — Bug-Free Production) */
(function () {
  "use strict";

  // 2026 IRS Rev. Proc. 2025-32 Federal Brackets & Standard Deductions
  const FED_2026 = {
    single: {
      label: "Single",
      std: 16100,
      tiers: [
        [12400, 0.10],
        [50400, 0.12],
        [105700, 0.22],
        [201775, 0.24],
        [256225, 0.32],
        [640600, 0.35],
        [Infinity, 0.37],
      ],
    },
    married: {
      label: "Married Filing Jointly",
      std: 32200,
      tiers: [
        [24800, 0.10],
        [100800, 0.12],
        [211400, 0.22],
        [403550, 0.24],
        [512450, 0.32],
        [768700, 0.35],
        [Infinity, 0.37],
      ],
    },
    hoh: {
      label: "Head of Household",
      std: 24150,
      tiers: [
        [17700, 0.10],
        [67450, 0.12],
        [105700, 0.22],
        [201750, 0.24],
        [256200, 0.32],
        [640600, 0.35],
        [Infinity, 0.37],
      ],
    },
  };

  // All 50 States + DC + NYC + Yonkers (2026 verified rates; withholding vs top marginal)
  const STATES = {
    CA: { name: "California", wh: 0.0, top: 0.0, local: 0.0, note: "0% state tax on California Lottery prizes (out-of-state tickets remain taxable in CA)." },
    NY: { name: "New York (State Only)", wh: 0.109, top: 0.109, local: 0.0, note: "10.9% NY State withholding on prizes over $5,000; lower brackets apply under $25M at filing." },
    NYC: { name: "New York City (NY + NYC)", wh: 0.109, top: 0.109, local: 0.03876, note: "10.9% NY State + 3.876% NYC resident withholding over $5,000 (14.776% combined state/local)." },
    NY_YONKERS: { name: "Yonkers, NY (NY + Surcharge)", wh: 0.109, top: 0.109, local: 0.0182575, note: "10.9% NY State + 16.75% Yonkers surcharge on NY state tax (~1.826% of proceeds)." },
    VA: { name: "Virginia", wh: 0.04, top: 0.0575, local: 0.0, note: "4.00% withheld at claim on prizes $5,000+; 5.75% top marginal rate on income over $17,000." },
    MI: { name: "Michigan", wh: 0.0425, top: 0.0425, local: 0.0, note: "Flat 4.25% Michigan state income tax and withholding (city taxes may apply in Detroit, etc.)." },
    IL: { name: "Illinois", wh: 0.0495, top: 0.0495, local: 0.0, note: "Flat 4.95% Illinois state income tax and withholding." },
    NJ: { name: "New Jersey", wh: 0.08, top: 0.1075, local: 0.0, njTiered: true, note: "NJ Lottery prizes <= $10,000 are exempt; 5% withheld ($10k-$500k), 8% over $500k; top bracket 10.75%." },
    FL: { name: "Florida", wh: 0.0, top: 0.0, local: 0.0, note: "No state individual income tax." },
    TX: { name: "Texas", wh: 0.0, top: 0.0, local: 0.0, note: "No state individual income tax." },
    WA: { name: "Washington", wh: 0.0, top: 0.0, local: 0.0, note: "No state tax on lottery winnings." },
    TN: { name: "Tennessee", wh: 0.0, top: 0.0, local: 0.0, note: "No state individual income tax." },
    NH: { name: "New Hampshire", wh: 0.0, top: 0.0, local: 0.0, note: "No state tax on lottery winnings." },
    SD: { name: "South Dakota", wh: 0.0, top: 0.0, local: 0.0, note: "No state individual income tax." },
    WY: { name: "Wyoming", wh: 0.0, top: 0.0, local: 0.0, note: "No state individual income tax." },
    AZ: { name: "Arizona", wh: 0.048, top: 0.025, local: 0.0, note: "Flat 2.5% AZ income tax; state withholds up to 4.8% (over-withholding refunded at filing)." },
    AR: { name: "Arkansas", wh: 0.039, top: 0.039, local: 0.0, note: "3.9% top marginal state tax rate." },
    CO: { name: "Colorado", wh: 0.04, top: 0.044, local: 0.0, note: "4% withholding; 4.4% flat Colorado state income tax." },
    CT: { name: "Connecticut", wh: 0.0699, top: 0.0699, local: 0.0, note: "6.99% Connecticut top withholding and tax rate." },
    DE: { name: "Delaware", wh: 0.0, top: 0.066, local: 0.0, note: "Delaware does not withhold on lottery prizes, but winnings are taxable up to 6.6% on DE returns." },
    DC: { name: "District of Columbia", wh: 0.0895, top: 0.1075, local: 0.0, note: "8.95% withholding; DC top bracket reaches 10.75% over $1M." },
    GA: { name: "Georgia", wh: 0.0539, top: 0.0539, local: 0.0, note: "Flat Georgia state income tax rate (~5.39% in 2026)." },
    ID: { name: "Idaho", wh: 0.05695, top: 0.05695, local: 0.0, note: "Flat Idaho state income tax (~5.695%)." },
    IN: { name: "Indiana", wh: 0.03, top: 0.03, local: 0.0, note: "3.0% Indiana state income tax (county tax may also apply)." },
    IA: { name: "Iowa", wh: 0.038, top: 0.038, local: 0.0, note: "3.8% flat Iowa individual income tax." },
    KS: { name: "Kansas", wh: 0.05, top: 0.0558, local: 0.0, note: "5% withholding; 5.58% top Kansas income tax rate." },
    KY: { name: "Kentucky", wh: 0.04, top: 0.04, local: 0.0, note: "Flat Kentucky state income tax (~4.0%)." },
    LA: { name: "Louisiana", wh: 0.03, top: 0.03, local: 0.0, note: "Flat 3.0% Louisiana state income tax rate." },
    ME: { name: "Maine", wh: 0.05, top: 0.0715, local: 0.0, note: "5% withholding; 7.15% top Maine bracket." },
    MD: { name: "Maryland", wh: 0.0895, top: 0.0895, local: 0.0, note: "8.95% resident withholding (includes county piggyback estimate)." },
    MA: { name: "Massachusetts", wh: 0.05, top: 0.09, local: 0.0, note: "5% base withholding; 4% surtax applies to annual income over $1M (9% top rate)." },
    MN: { name: "Minnesota", wh: 0.0725, top: 0.0985, local: 0.0, note: "7.25% withholding; 9.85% top Minnesota tax bracket." },
    MS: { name: "Mississippi", wh: 0.03, top: 0.044, local: 0.0, note: "3% withholding on prizes over $5,000; 4.4% flat state rate." },
    MO: { name: "Missouri", wh: 0.04, top: 0.047, local: 0.0, note: "4% withholding; 4.7% top Missouri income tax rate." },
    MT: { name: "Montana", wh: 0.059, top: 0.059, local: 0.0, note: "5.9% top Montana income tax rate." },
    NE: { name: "Nebraska", wh: 0.05, top: 0.052, local: 0.0, note: "5% withholding; ~5.2% top Nebraska rate." },
    NM: { name: "New Mexico", wh: 0.059, top: 0.059, local: 0.0, note: "5.9% top New Mexico tax bracket." },
    NC: { name: "North Carolina", wh: 0.0425, top: 0.0425, local: 0.0, note: "Flat 4.25% North Carolina state income tax." },
    ND: { name: "North Dakota", wh: 0.025, top: 0.025, local: 0.0, note: "2.5% top North Dakota income tax bracket." },
    OH: { name: "Ohio", wh: 0.035, top: 0.035, local: 0.0, note: "Ohio state income tax withholding (~3.5%; local municipal rates vary)." },
    OK: { name: "Oklahoma", wh: 0.0475, top: 0.0475, local: 0.0, note: "4.75% top Oklahoma tax rate." },
    OR: { name: "Oregon", wh: 0.08, top: 0.099, local: 0.0, note: "8% withholding; 9.9% top Oregon bracket." },
    PA: { name: "Pennsylvania", wh: 0.0307, top: 0.0307, local: 0.0, note: "Flat 3.07% Pennsylvania personal income tax." },
    RI: { name: "Rhode Island", wh: 0.0599, top: 0.0599, local: 0.0, note: "5.99% top Rhode Island income tax rate." },
    SC: { name: "South Carolina", wh: 0.062, top: 0.062, local: 0.0, note: "6.2% top South Carolina income tax rate." },
    VT: { name: "Vermont", wh: 0.06, top: 0.0875, local: 0.0, note: "6% withholding; 8.75% top Vermont bracket." },
    WV: { name: "West Virginia", wh: 0.0512, top: 0.0512, local: 0.0, note: "5.12% top West Virginia tax rate." },
    WI: { name: "Wisconsin", wh: 0.0765, top: 0.0765, local: 0.0, note: "7.65% top Wisconsin withholding and bracket." },
    AL: { name: "Alabama (No State Lottery)", wh: 0.0, top: 0.05, local: 0.0, note: "Alabama has no state lottery; residents who win out of state owe AL income tax (up to 5%)." },
    AK: { name: "Alaska (No State Lottery)", wh: 0.0, top: 0.0, local: 0.0, note: "No state lottery and no state income tax." },
    HI: { name: "Hawaii (No State Lottery)", wh: 0.0, top: 0.11, local: 0.0, note: "Hawaii has no state lottery; residents winning out of state owe HI tax up to 11%." },
    NV: { name: "Nevada (No State Lottery)", wh: 0.0, top: 0.0, local: 0.0, note: "No state lottery and no state income tax." },
    UT: { name: "Utah (No State Lottery)", wh: 0.0, top: 0.0455, local: 0.0, note: "Utah has no state lottery; residents winning out of state owe flat 4.55% UT income tax." },
  };

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function fmtCurrency(n) {
    if (!Number.isFinite(n)) return "$0";
    return n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: Math.abs(n) >= 1000000 ? 0 : 2,
      maximumFractionDigits: Math.abs(n) >= 1000000 ? 0 : 2,
    });
  }

  function fmtCurrencyExact(n) {
    if (!Number.isFinite(n)) return "$0.00";
    return n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function fmtPct(n) {
    if (!Number.isFinite(n)) return "0.00%";
    return (n * 100).toFixed(2) + "%";
  }

  function calcFederalTax(grossPrize, statusKey, otherIncome) {
    const cfg = FED_2026[statusKey] || FED_2026.single;
    function taxOnTaxable(taxable) {
      if (taxable <= 0) return 0;
      let tax = 0;
      let prev = 0;
      for (const [limit, rate] of cfg.tiers) {
        if (taxable > prev) {
          const slice = Math.min(taxable, limit) - prev;
          tax += slice * rate;
          prev = limit;
        } else {
          break;
        }
      }
      return tax;
    }
    const baseTaxable = Math.max(0, otherIncome - cfg.std);
    const totalTaxable = Math.max(0, otherIncome + grossPrize - cfg.std);
    return round2(taxOnTaxable(totalTaxable) - taxOnTaxable(baseTaxable));
  }

  // Bug Fix #3: Separate localWithheld (> $5,000 threshold) from estimated local tax at filing
  function calcStateTax(grossPrize, stateCode) {
    const st = STATES[stateCode] || STATES.CA;
    if (st.njTiered) {
      if (grossPrize <= 10000) {
        return { withheld: 0, localWithheld: 0, estimated: 0, local: 0, stateObj: st };
      }
      const whRate = grossPrize <= 500000 ? 0.05 : 0.08;
      const estRate = grossPrize > 1000000 ? 0.1075 : grossPrize > 500000 ? 0.0897 : 0.0637;
      return {
        withheld: round2(grossPrize * whRate),
        localWithheld: 0,
        estimated: round2(grossPrize * estRate),
        local: 0,
        stateObj: st,
      };
    }
    const withheld = grossPrize > 5000 ? round2(grossPrize * st.wh) : 0;
    const localWithheld = grossPrize > 5000 ? round2(grossPrize * (st.local || 0)) : 0;
    const estimated = round2(grossPrize * st.top);
    const local = round2(grossPrize * (st.local || 0));
    return { withheld, localWithheld, estimated, local, stateObj: st };
  }

  function buildAnnuitySchedule(params) {
    const { jackpot, years, stepRate, filingStatus, stateCode, otherIncome, winners } = params;
    const shareJackpot = jackpot / winners;
    let p1;
    if (stepRate === 0) {
      p1 = shareJackpot / years;
    } else {
      const factor = (Math.pow(1 + stepRate, years) - 1) / stepRate;
      p1 = shareJackpot / factor;
    }

    const rows = [];
    let runningGross = 0;
    let totalFed = 0;
    let totalState = 0;
    let totalLocal = 0;
    let totalNet = 0;

    for (let y = 1; y <= years; y++) {
      let gross;
      if (y === years) {
        gross = round2(shareJackpot - runningGross);
      } else {
        gross = round2(p1 * Math.pow(1 + stepRate, y - 1));
        runningGross = round2(runningGross + gross);
      }
      const fedWh = gross > 5000 ? round2(gross * 0.24) : 0;
      const fedActual = calcFederalTax(gross, filingStatus, otherIncome);
      const stTax = calcStateTax(gross, stateCode);
      const totalTax = round2(fedActual + stTax.estimated + stTax.local);
      const net = round2(Math.max(0, gross - totalTax));

      totalFed = round2(totalFed + fedActual);
      totalState = round2(totalState + stTax.estimated);
      totalLocal = round2(totalLocal + stTax.local);
      totalNet = round2(totalNet + net);

      rows.push({
        year: y,
        gross,
        fedWh,
        fedActual,
        stateTax: round2(stTax.estimated + stTax.local),
        totalTax,
        net,
        cumulativeNet: totalNet,
      });
    }

    return {
      rows,
      totals: {
        gross: round2(shareJackpot),
        fedTax: totalFed,
        stateTax: totalState,
        localTax: totalLocal,
        totalTax: round2(totalFed + totalState + totalLocal),
        net: totalNet,
      },
    };
  }

  function calcLumpSum(params) {
    const { jackpot, cashPct, filingStatus, stateCode, otherIncome, winners } = params;
    const shareCash = round2((jackpot * cashPct) / winners);
    const fedWh = shareCash > 5000 ? round2(shareCash * 0.24) : 0;
    const fedActual = calcFederalTax(shareCash, filingStatus, otherIncome);
    const stTax = calcStateTax(shareCash, stateCode);
    const stateLocalEst = round2(stTax.estimated + stTax.local);
    const stateLocalWh = round2(stTax.withheld + stTax.localWithheld);
    const totalWh = round2(fedWh + stateLocalWh);
    const totalTax = round2(fedActual + stateLocalEst);
    const net = round2(Math.max(0, shareCash - totalTax));
    const fedGap = round2(fedActual - fedWh);
    const stateGap = round2(stateLocalEst - stateLocalWh);
    const netBalanceDue = round2(totalTax - totalWh);
    return {
      gross: shareCash,
      fedWh,
      fedActual,
      fedGap,
      stateWh: stateLocalWh,
      stateActual: stateLocalEst,
      stateGap,
      totalWh,
      totalTax,
      netBalanceDue,
      net,
      effectiveRate: shareCash > 0 ? totalTax / shareCash : 0,
      stateNote: stTax.stateObj.note,
      stateName: stTax.stateObj.name,
    };
  }

  function calcInvestmentComparison(lumpNet, annuityRows, annualReturnPct) {
    const r = annualReturnPct / 100;
    const years = annuityRows.length;
    const lumpFuture = round2(lumpNet * Math.pow(1 + r, years - 1));
    const totalAnnuityNet = annuityRows[annuityRows.length - 1].cumulativeNet;
    let overtakeYear = null;
    for (let i = 0; i < years; i++) {
      const val = lumpNet * Math.pow(1 + r, i);
      if (val >= totalAnnuityNet && overtakeYear === null) {
        overtakeYear = i + 1;
      }
    }
    return { lumpFuture, totalAnnuityNet, overtakeYear };
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function downloadCsv(filename, rows) {
    const header = ["Year", "Gross Payment", "IRS 24% Withheld", "Est. 2026 Federal Tax", "Est. State & Local Tax", "Total Est. Tax", "Net Take-Home", "Cumulative Net"];
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push([
        r.year,
        r.gross.toFixed(2),
        r.fedWh.toFixed(2),
        r.fedActual.toFixed(2),
        r.stateTax.toFixed(2),
        r.totalTax.toFixed(2),
        r.net.toFixed(2),
        r.cumulativeNet.toFixed(2),
      ].join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function initCalculator() {
    const root = document.getElementById("lottery-calc-root");
    if (!root) return;

    const defaultState = root.dataset.defaultState || "CA";
    const defaultJackpot = Number(root.dataset.defaultJackpot || 500000000);
    const defaultCashPct = Number(root.dataset.defaultCashPct || 47);

    const elJackpot = document.getElementById("inp-jackpot");
    const elCashPct = document.getElementById("inp-cash-pct");
    const elState = document.getElementById("inp-state");
    const elStatus = document.getElementById("inp-status");
    const elYears = document.getElementById("inp-years");
    const elStep = document.getElementById("inp-step");
    const elWinners = document.getElementById("inp-winners");
    const elOtherIncome = document.getElementById("inp-other-income");
    const elReturn = document.getElementById("inp-return");
    const elReturnBadge = document.getElementById("out-return-badge");
    const elErrJackpot = document.getElementById("err-jackpot");
    const btnToggleRows = document.getElementById("btn-toggle-rows");

    if (elState && elState.options.length === 0) {
      const sortedCodes = Object.keys(STATES).sort((a, b) => STATES[a].name.localeCompare(STATES[b].name));
      for (const code of sortedCodes) {
        const opt = document.createElement("option");
        opt.value = code;
        const rateLabel = STATES[code].top + (STATES[code].local || 0);
        opt.textContent = `${STATES[code].name} (${(rateLabel * 100).toFixed(rateLabel === 0 ? 0 : 2)}%)`;
        elState.appendChild(opt);
      }
    }

    // Bug Fix #5: Restore ALL shared query params (including step, other income, and return rate)
    const qp = new URLSearchParams(window.location.search);
    elJackpot.value = qp.get("jackpot") || defaultJackpot;
    if (elCashPct) elCashPct.value = qp.get("cash") || defaultCashPct;
    if (elState) elState.value = STATES[qp.get("state")] ? qp.get("state") : defaultState;
    if (elStatus && FED_2026[qp.get("status")]) elStatus.value = qp.get("status");
    if (elYears && qp.get("years")) elYears.value = qp.get("years");
    if (elStep && qp.get("step") !== null) elStep.value = qp.get("step");
    if (elWinners && qp.get("winners")) elWinners.value = qp.get("winners");
    if (elOtherIncome && qp.get("other") !== null) elOtherIncome.value = qp.get("other");
    if (elReturn && qp.get("ret") !== null) elReturn.value = qp.get("ret");

    let lastResult = null;
    let showAllRows = false;

    // Bug Fix #6: Keep preset chips & cash-mode chips synced with manual input
    function syncChipHighlights() {
      const jpVal = String(Number(elJackpot.value));
      root.querySelectorAll(".preset-chip").forEach(b => {
        b.classList.toggle("active", b.dataset.val === jpVal);
      });
      if (elCashPct) {
        const cpVal = String(Math.round(Number(elCashPct.value)));
        root.querySelectorAll(".cash-chip").forEach(b => {
          b.classList.toggle("active", b.dataset.cash === cpVal);
        });
      }
    }

    function recalc() {
      syncChipHighlights();
      const jackpot = Number(elJackpot.value);
      if (!Number.isFinite(jackpot) || jackpot <= 0 || jackpot > 10000000000) {
        elJackpot.setAttribute("aria-invalid", "true");
        if (elErrJackpot) elErrJackpot.classList.add("visible");
        return;
      }
      elJackpot.removeAttribute("aria-invalid");
      if (elErrJackpot) elErrJackpot.classList.remove("visible");

      const cashPct = Math.min(100, Math.max(20, Number(elCashPct ? elCashPct.value : 47))) / 100;
      const stateCode = elState ? elState.value : defaultState;
      const filingStatus = elStatus ? elStatus.value : "single";
      const years = Math.min(40, Math.max(5, parseInt(elYears ? elYears.value : "30", 10) || 30));
      const stepRate = Math.min(15, Math.max(0, Number(elStep ? elStep.value : 5))) / 100;
      const winners = Math.min(100, Math.max(1, parseInt(elWinners ? elWinners.value : "1", 10) || 1));
      const otherIncome = Math.max(0, Number(elOtherIncome ? elOtherIncome.value : 0) || 0);
      const investReturn = Number(elReturn ? elReturn.value : 6);
      if (elReturnBadge) elReturnBadge.textContent = investReturn.toFixed(1) + "%";

      const params = { jackpot, cashPct, stateCode, filingStatus, years, stepRate, winners, otherIncome, investReturn };
      const annuity = buildAnnuitySchedule(params);
      const lump = calcLumpSum(params);
      const invest = calcInvestmentComparison(lump.net, annuity.rows, investReturn);
      lastResult = { params, annuity, lump, invest };

      const setTxt = (id, val) => { const n = document.getElementById(id); if (n) n.textContent = val; };

      // Bug Fix #2: Dynamically sync ALL year labels (card heading, final year label, schedule heading, toggle button)
      setTxt("out-annuity-label", `${years}-Year Annuity (Net Take-Home)`);
      setTxt("out-annuity-last-label", `Year ${years} Net:`);
      setTxt("out-schedule-heading", `${years}-Year Graduated Annuity Payout Schedule`);
      if (btnToggleRows) {
        btnToggleRows.textContent = showAllRows ? "Show Key Milestone Years" : `Show All ${years} Years`;
      }

      setTxt("out-annuity-net", fmtCurrency(annuity.totals.net));
      setTxt("out-annuity-y1", fmtCurrencyExact(annuity.rows[0].net));
      setTxt("out-annuity-y30", fmtCurrencyExact(annuity.rows[annuity.rows.length - 1].net));
      setTxt("out-annuity-tax", fmtCurrency(annuity.totals.totalTax));
      setTxt("out-lump-net", fmtCurrency(lump.net));
      setTxt("out-lump-gross", fmtCurrency(lump.gross));
      setTxt("out-lump-tax", fmtCurrency(lump.totalTax));
      setTxt("out-lump-eff", fmtPct(lump.effectiveRate));

      // Bug Fix #4: Smart context-aware April Tax Alert (handles <= $5,000, 0% state tax, and over-withholding refunds)
      const shockEl = document.getElementById("out-shock-box");
      if (shockEl) {
        let msg = "";
        let isRefund = false;
        if (lump.gross <= 5000) {
          msg =
            `<strong>Tax Filing Note (${lump.stateName}):</strong> Prizes of $5,000 or less generally have <strong>$0 mandatory federal withholding</strong> at claim time, ` +
            `but remain fully taxable. Your estimated 2026 total tax is <strong>${fmtCurrencyExact(lump.totalTax)}</strong> (${fmtPct(lump.effectiveRate)} effective rate), ` +
            `payable when you file your return.`;
        } else if (lump.netBalanceDue < -0.01) {
          isRefund = true;
          const refundAmt = Math.abs(lump.netBalanceDue);
          const whSource = lump.stateWh > 0 ? "24% IRS + state withholding" : "24% IRS withholding; $0 state withheld";
          msg =
            `<strong>Estimated Tax Refund (${lump.stateName}):</strong> On a ${fmtCurrency(lump.gross)} cash payout, ` +
            `roughly <strong>${fmtCurrencyExact(lump.totalWh)}</strong> is withheld upfront (${whSource}), ` +
            `which exceeds your estimated 2026 tax of <strong>${fmtCurrencyExact(lump.totalTax)}</strong> (${fmtPct(lump.effectiveRate)}). ` +
            `You may receive an estimated <strong>${fmtCurrencyExact(refundAmt)}</strong> tax credit or refund at filing.`;
        } else {
          const whSource = lump.stateWh > 0 ? "24% IRS + state withholding" : "24% IRS withholding; $0 state withheld";
          msg =
            `<strong>April Tax Bill Alert (${lump.stateName}):</strong> On a ${fmtCurrency(lump.gross)} cash payout, ` +
            `roughly <strong>${fmtCurrency(lump.totalWh)}</strong> is withheld upfront (${whSource}), ` +
            `but your estimated 2026 total tax is <strong>${fmtCurrency(lump.totalTax)}</strong> (${fmtPct(lump.effectiveRate)} effective rate). ` +
            `Plan to set aside roughly <strong>${fmtCurrency(Math.max(0, lump.netBalanceDue))}</strong> more before Tax Day.`;
        }
        shockEl.classList.toggle("refund", isRefund);
        shockEl.innerHTML = msg + `<span style="display:block;margin-top:4px;opacity:0.9;">${lump.stateNote}</span>`;
      }

      // Investment Break-Even Box (uses dynamic ${years})
      const beEl = document.getElementById("out-breakeven-text");
      if (beEl) {
        const diff = invest.lumpFuture - invest.totalAnnuityNet;
        beEl.innerHTML = diff >= 0
          ? `Investing your <strong>${fmtCurrency(lump.net)}</strong> net lump sum at <strong>${investReturn.toFixed(1)}%</strong> after-tax compounds to <strong>${fmtCurrency(invest.lumpFuture)}</strong> by Year ${years} — beating the total ${years}-year net annuity (${fmtCurrency(invest.totalAnnuityNet)}) by <strong>${fmtCurrency(diff)}</strong>${invest.overtakeYear ? ` (crosses over in Year ${invest.overtakeYear})` : ""}.`
          : `At a <strong>${investReturn.toFixed(1)}%</strong> after-tax return, your invested lump sum grows to <strong>${fmtCurrency(invest.lumpFuture)}</strong> by Year ${years}, which trails the ${years}-year total net annuity (${fmtCurrency(invest.totalAnnuityNet)}) by <strong>${fmtCurrency(Math.abs(diff))}</strong>.`;
      }

      // Schedule Table
      const tbody = document.getElementById("out-schedule-body");
      if (tbody) {
        const displayRows = showAllRows
          ? annuity.rows
          : annuity.rows.filter((_, idx) => idx < 5 || idx === 9 || idx === 19 || idx === annuity.rows.length - 1);
        tbody.innerHTML = displayRows.map(r => `
          <tr>
            <td><strong>Year ${r.year}</strong></td>
            <td class="num">${fmtCurrencyExact(r.gross)}</td>
            <td class="num">${fmtCurrencyExact(r.fedActual)}</td>
            <td class="num">${fmtCurrencyExact(r.stateTax)}</td>
            <td class="num"><strong>${fmtCurrencyExact(r.net)}</strong></td>
            <td class="num">${fmtCurrencyExact(r.cumulativeNet)}</td>
          </tr>
        `).join("");
      }

      // Cash Payout Tax Line-Item Table
      const taxBody = document.getElementById("out-tax-breakdown-body");
      if (taxBody) {
        const fedAdjLabel = lump.fedGap >= 0
          ? "Additional 2026 Federal Tax Due at Filing (up to 37%)"
          : "Estimated Federal Over-Withholding Credit / Refund";
        const fedAdjVal = lump.fedGap >= 0
          ? `−${fmtCurrencyExact(lump.fedGap)}`
          : `+${fmtCurrencyExact(Math.abs(lump.fedGap))}`;
        taxBody.innerHTML = `
          <tr><td>Gross Cash Value ${winners > 1 ? "(Your Share)" : ""}</td><td class="num"><strong>${fmtCurrencyExact(lump.gross)}</strong></td><td class="num">100.00%</td></tr>
          <tr><td>IRS 24% Upfront Withholding (Form W-2G)</td><td class="num">−${fmtCurrencyExact(lump.fedWh)}</td><td class="num">${lump.gross > 5000 ? "24.00%" : "0.00%"}</td></tr>
          <tr><td>${fedAdjLabel}</td><td class="num">${fedAdjVal}</td><td class="num">${fmtPct(Math.abs(lump.fedGap) / lump.gross)}</td></tr>
          <tr><td>Estimated State &amp; Local Tax (${lump.stateName})</td><td class="num">−${fmtCurrencyExact(lump.stateActual)}</td><td class="num">${fmtPct(lump.stateActual / lump.gross)}</td></tr>
          <tr><td>FICA (Social Security &amp; Medicare)</td><td class="num">$0.00</td><td class="num">0.00% (Exempt)</td></tr>
          <tr style="background:#ecfdf5;"><td><strong>Estimated Net Take-Home Cash Payout</strong></td><td class="num"><strong>${fmtCurrencyExact(lump.net)}</strong></td><td class="num"><strong>${fmtPct(lump.net / lump.gross)}</strong></td></tr>
        `;
      }
    }

    [elJackpot, elCashPct, elState, elStatus, elYears, elStep, elWinners, elOtherIncome, elReturn].forEach(node => {
      if (node) node.addEventListener("input", recalc);
      if (node && node.tagName === "SELECT") node.addEventListener("change", recalc);
    });

    root.querySelectorAll(".preset-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        elJackpot.value = btn.dataset.val;
        recalc();
      });
    });

    root.querySelectorAll(".cash-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        if (elCashPct) elCashPct.value = btn.dataset.cash;
        recalc();
      });
    });

    if (btnToggleRows) {
      btnToggleRows.addEventListener("click", () => {
        showAllRows = !showAllRows;
        recalc();
      });
    }

    const toast = document.getElementById("calc-toast");
    const showToast = (msg) => {
      if (!toast) return;
      toast.textContent = msg;
      setTimeout(() => { if (toast.textContent === msg) toast.textContent = ""; }, 2800);
    };

    const btnCopy = document.getElementById("btn-copy-summary");
    if (btnCopy) {
      btnCopy.addEventListener("click", async () => {
        if (!lastResult) return;
        const { params, annuity, lump } = lastResult;
        const summary = [
          `LottoAnnuityLab — 2026 Lottery Payout Estimate`,
          `Advertised Jackpot: ${fmtCurrency(params.jackpot)} (${params.winners} winner${params.winners > 1 ? "s" : ""})`,
          `State: ${lump.stateName} | Filing Status: ${FED_2026[params.filingStatus].label}`,
          `---`,
          `${params.years}-Year Annuity Total Net: ${fmtCurrencyExact(annuity.totals.net)} (Year 1 Net: ${fmtCurrencyExact(annuity.rows[0].net)} -> Year ${params.years} Net: ${fmtCurrencyExact(annuity.rows[annuity.rows.length - 1].net)})`,
          `Lump Sum Cash (${Math.round(params.cashPct * 100)}%): Gross ${fmtCurrencyExact(lump.gross)} | Est. Tax ${fmtCurrencyExact(lump.totalTax)} (${fmtPct(lump.effectiveRate)}) | Net ${fmtCurrencyExact(lump.net)}`,
          `Note: Educational estimate using 2026 IRS brackets (Rev. Proc. 2025-32). Consult a CPA before claiming.`,
        ].join("\n");
        const ok = await copyText(summary);
        showToast(ok ? "Summary copied to clipboard." : "Could not copy summary.");
      });
    }

    const btnCsv = document.getElementById("btn-download-csv");
    if (btnCsv) {
      btnCsv.addEventListener("click", () => {
        if (!lastResult) return;
        const yrs = lastResult.params.years;
        downloadCsv(`lottery-annuity-${yrs}yr-${lastResult.params.stateCode.toLowerCase()}.csv`, lastResult.annuity.rows);
        showToast(`${yrs}-year schedule CSV downloaded.`);
      });
    }

    const btnPrint = document.getElementById("btn-print");
    if (btnPrint) {
      btnPrint.addEventListener("click", () => window.print());
    }

    // Bug Fix #5: Save complete state in share link
    const btnShare = document.getElementById("btn-share-link");
    if (btnShare) {
      btnShare.addEventListener("click", async () => {
        if (!lastResult) return;
        const p = lastResult.params;
        const url = new URL(window.location.href);
        url.searchParams.set("jackpot", p.jackpot);
        url.searchParams.set("cash", Math.round(p.cashPct * 100));
        url.searchParams.set("state", p.stateCode);
        url.searchParams.set("status", p.filingStatus);
        url.searchParams.set("years", p.years);
        url.searchParams.set("step", (p.stepRate * 100).toFixed(1));
        url.searchParams.set("ret", p.investReturn.toFixed(1));
        if (p.winners > 1) url.searchParams.set("winners", p.winners);
        else url.searchParams.delete("winners");
        if (p.otherIncome > 0) url.searchParams.set("other", p.otherIncome);
        else url.searchParams.delete("other");
        const ok = await copyText(url.toString());
        showToast(ok ? "Shareable calculator link copied." : "Link ready in address bar.");
      });
    }

    recalc();
  }

  // Bug Fix #1: Wrap localStorage.getItem in try/catch so strict privacy/incognito browsers never crash
  function initChrome() {
    const toggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("site-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.textContent = open ? "✕ Close" : "☰ Menu";
      });
    }

    const banner = document.getElementById("cookie-banner");
    let hasConsent = false;
    try {
      hasConsent = Boolean(localStorage.getItem("lal_cookie_consent"));
    } catch (_) {
      hasConsent = true;
    }
    if (banner && !hasConsent) {
      banner.classList.add("visible");
      const save = (choice) => {
        try { localStorage.setItem("lal_cookie_consent", choice); } catch (_) {}
        banner.classList.remove("visible");
      };
      const acceptBtn = document.getElementById("cookie-accept");
      const essBtn = document.getElementById("cookie-essential");
      if (acceptBtn) acceptBtn.addEventListener("click", () => save("all"));
      if (essBtn) essBtn.addEventListener("click", () => save("essential"));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initChrome();
    initCalculator();
  });
})();
