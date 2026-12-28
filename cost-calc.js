(function () {
  var form = document.querySelector("[data-cost-form]");
  var body = document.querySelector("[data-cost-result] tbody");
  var warning = document.querySelector("[data-cost-warning]");
  if (!form || !body) return;

  var lang = document.documentElement.getAttribute("data-page-lang") === "en" ? "en" : "zh";

  form.querySelectorAll("option[data-zh]").forEach(function (option) {
    option.textContent = option.getAttribute(lang === "en" ? "data-en" : "data-zh");
  });

  function money(value) {
    var rounded = Math.round((value + Number.EPSILON) * 100) / 100;
    var digits = Math.round(rounded) === rounded ? 0 : 2;
    return "RM" + rounded.toLocaleString("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: 2 });
  }

  function dutyOnSlice(slice, rate) {
    if (slice <= 0) return 0;
    return Math.ceil(slice / 100) * rate;
  }

  function transferStamp(price, buyer, property) {
    if (buyer === "foreign") return dutyOnSlice(price, property === "shop" ? 4 : 8);
    return (
      dutyOnSlice(Math.min(price, 100000), 1) +
      dutyOnSlice(Math.max(0, Math.min(price, 500000) - 100000), 2) +
      dutyOnSlice(Math.max(0, Math.min(price, 1000000) - 500000), 3) +
      dutyOnSlice(Math.max(0, price - 1000000), 4)
    );
  }

  function loanStamp(loan) {
    if (loan <= 0) return 0;
    return Math.ceil(loan / 1000) * 5;
  }

  function tableA(amount) {
    if (amount <= 0) return 0;
    var fee = Math.min(amount, 500000) * 0.0125 + Math.max(0, Math.min(amount, 7500000) - 500000) * 0.01;
    return Math.max(500, fee);
  }

  function valuationFee(price) {
    var fee =
      Math.min(price, 100000) * 0.0025 +
      Math.max(0, Math.min(price, 2000000) - 100000) * 0.002 +
      Math.max(0, Math.min(price, 7000000) - 2000000) * (1 / 6 / 100) +
      Math.max(0, Math.min(price, 15000000) - 7000000) * 0.00125;
    return Math.max(400, fee);
  }

  function registrationFee(price) {
    if (price <= 500000) return null;
    if (price <= 600000) return 2500;
    if (price <= 700000) return 3000;
    if (price <= 800000) return 3500;
    if (price <= 900000) return 4000;
    if (price <= 1000000) return 4500;
    return 4500 + Math.ceil((price - 1000000) / 50000) * 250;
  }

  function label(zh, en) {
    return lang === "en" ? en : zh;
  }

  function render() {
    var price = Number(form.price.value);
    var buyer = form.buyer.value;
    var property = form.property.value;
    var margin = Number(form.margin.value);
    var firstHome = form.firstHome.checked;
    if (!(price > 0) || !(margin >= 0) || margin > 100) {
      body.innerHTML = "";
      warning.hidden = false;
      warning.textContent = label("请填一个大于 0 的价格，贷款成数在 0 到 100 之间。", "Enter a price above 0, and a loan margin from 0 to 100.");
      return;
    }

    var loan = Math.round(price * margin) / 100;
    var exempt = firstHome && buyer === "citizen" && property === "home" && price <= 500000;
    var stampBuyer = buyer === "foreign" ? "foreign" : "citizen";
    var stamp = exempt ? 0 : transferStamp(price, stampBuyer, property);
    var loanDuty = exempt ? 0 : loanStamp(loan);
    var spaFee = tableA(price);
    var loanFee = tableA(loan);
    var valuation = valuationFee(price);
    var foreignInterest = buyer !== "citizen";
    var consent = 0;
    var application = 0;
    if (foreignInterest) {
      consent = property === "shop" ? Math.max(30000, price * 0.03) : Math.max(30000, price * 0.03);
      application = 2000;
    }
    var registration = registrationFee(price);
    var down = price - loan;
    var cash = down + stamp + loanDuty + spaFee + spaFee * 0.08 + loanFee + loanFee * 0.08 + valuation + valuation * 0.08 + consent + application + (registration || 0);

    var notes = [];
    if (foreignInterest && price < 1000000) {
      notes.push(label("这个价格低于柔佛外国利益门槛 RM1,000,000。下面的费用仍按公式估算，但不代表这个单位可以买。", "This price is below Johor's foreign-interest minimum of RM1,000,000. The costs below still follow the formulas, but that does not mean the unit can be bought."));
    }
    if (foreignInterest && property === "home") {
      notes.push(label("外国利益买有地住宅，须两层及以上，或符合条件的公寓。一层或一层半排屋不能买。", "Foreign interest buying a landed home needs two storeys or more, or a qualifying apartment. A single-storey or 1.5-storey terrace cannot be bought."));
    }
    if (foreignInterest && property === "shop") {
      notes.push(label("外国利益买店屋，须三层及以上。店屋的外国买家印花税按非住宅每 RM100 收 RM4，不是住宅的 RM8。", "Foreign interest buying a shophouse needs three storeys or more. A foreign buyer of a shophouse pays the non-residential stamp duty of RM4 per RM100, not the residential RM8."));
    }
    if (buyer === "pr") {
      notes.push(label("永久居民的转让印花税按公民分段税率，但在柔佛仍属外国利益，所以同意费和申请费仍要算。", "A permanent resident pays the citizen stamp-duty bands, but still counts as foreign interest in Johor, so the consent fee and application fee are included."));
    }
    if (firstHome && !exempt) {
      notes.push(label("首次置业豁免只适用于马来西亚公民、住宅、市值不超过 RM500,000。这个输入不符合，所以印花税仍按普通税率算。", "The first-home exemption applies only to a Malaysian citizen buying a home with a market value of not more than RM500,000. This input does not qualify, so stamp duty is calculated at the ordinary rates."));
    }
    if (registration == null) {
      notes.push(label("这个价格的土地局登记费未列入计算，要向土地局核对。", "The land-office registration fee for this price is not included. Check it with the land office."));
    }
    if (price > 7500000) {
      notes.push(label("价格超过 RM7,500,000 时，律师费超出部分可以商议，最高仍是 1%。这里先按 1% 估算。", "Above RM7,500,000 the legal fee on the excess is negotiable, up to 1%. This estimate uses 1%."));
    }

    warning.hidden = notes.length === 0;
    warning.textContent = notes.join(" ");

    var rows = [
      [label("转让印花税", "Transfer stamp duty"), money(stamp)],
      [label("假设贷款", "Assumed loan"), money(loan)],
      [label("贷款印花税", "Loan stamp duty"), money(loanDuty)],
      [label("买卖律师费", "Sale legal fee"), money(spaFee)],
      [label("买卖律师费服务税 8%", "Service tax 8% on the sale fee"), money(spaFee * 0.08)],
      [label("贷款律师费", "Loan legal fee"), money(loanFee)],
      [label("贷款律师费服务税 8%", "Service tax 8% on the loan fee"), money(loanFee * 0.08)],
      [label("估价费", "Valuation fee"), money(valuation)],
      [label("估价费服务税 8%", "Service tax 8% on the valuation fee"), money(valuation * 0.08)],
      [label("柔佛州同意费", "Johor state consent fee"), money(consent)],
      [label("外国利益申请费", "Foreign-interest application fee"), money(application)],
      [label("土地局转让登记费", "Land-office registration fee"), registration == null ? label("未计入", "Not included") : money(registration)],
      [label("首期", "Down payment"), money(down)],
      [label("假设一开始要准备的现金", "Hypothetical cash needed at the start"), money(cash)],
    ];

    body.innerHTML = rows
      .map(function (row) {
        return "<tr><th scope=\"row\">" + row[0] + "</th><td>" + row[1] + "</td></tr>";
      })
      .join("");
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.buyer.addEventListener("change", function () {
    if (form.buyer.value === "citizen" && Number(form.margin.value) === 70) form.margin.value = 90;
    if (form.buyer.value !== "citizen" && Number(form.margin.value) === 90) form.margin.value = 70;
    render();
  });
  render();
})();
