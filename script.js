
// D3 heatmap script
const width = 900, height = 480, margin = {top:50,right:30,bottom:80,left:120};
const svg = d3.select("#chart").append("svg")
  .attr("width", width)
  .attr("height", height);

const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
const innerW = width - margin.left - margin.right;
const innerH = height - margin.top - margin.bottom;

const tooltip = d3.select("body").append("div").attr("class","tooltip").style("opacity",0);

let data;
d3.csv("data/heatmap_agg.csv").then(raw => {
  data = raw.map(d=>{
    return {country:d.country, EN:+d.EN||0, MI:+d.MI||0, SE:+d.SE||0, EX:+d.EX||0};
  });

  const levels = ["EN","MI","SE","EX"];
  const countries = data.map(d=>d.country);

  // create matrix
  const values = [];
  data.forEach((row,i)=>{
    levels.forEach((lvl,j)=>{
      values.push({country:row.country, level:lvl, value:+row[lvl], i:i, j:j});
    });
  });

  const x = d3.scaleBand().range([0, innerW]).domain(levels).padding(0.05);
  const y = d3.scaleBand().range([0, innerH]).domain(countries).padding(0.05);

  const maxVal = d3.max(values, d=>d.value);
  const colorScale = d3.scaleSequential().domain([0, maxVal]).interpolator(d3.interpolateBlues);

  // axes labels
  g.append("g").attr("transform",`translate(0,${innerH})`).call(d3.axisBottom(x));
  g.append("g").call(d3.axisLeft(y));

  // cells
  const cells = g.selectAll(".cell").data(values).enter().append("rect")
    .attr("class","cell")
    .attr("x", d=>x(d.level))
    .attr("y", d=>y(d.country))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("fill", d=> colorScale(d.value))
    .on("mouseover", (event,d)=>{
      tooltip.style("opacity",1).html(`<strong>${d.country}</strong><br>${d.level} — $${Math.round(d.value)}`)
        .style("left",(event.pageX+12)+"px").style("top",(event.pageY-28)+"px");
    })
    .on("mousemove",(event)=>{
      tooltip.style("left",(event.pageX+12)+"px").style("top",(event.pageY-28)+"px");
    })
    .on("mouseout", ()=>tooltip.style("opacity",0));

  // legend
  const legendW = 300, legendH = 10;
  const legendSvg = d3.select("#legend").append("svg").attr("width", legendW).attr("height",40);
  const defs = legendSvg.append("defs");
  const linearGradient = defs.append("linearGradient").attr("id","gradient");
  linearGradient.append("stop").attr("offset","0%").attr("stop-color", d3.interpolateBlues(0));
  linearGradient.append("stop").attr("offset","100%").attr("stop-color", d3.interpolateBlues(1));
  legendSvg.append("rect").attr("x",0).attr("y",0).attr("width",legendW).attr("height",legendH).style("fill","url(#gradient)");
  const legendScale = d3.scaleLinear().domain([0,maxVal]).range([0,legendW]);
  const legendAxis = d3.axisBottom(legendScale).ticks(5).tickFormat(d => `$${Math.round(d)}`);
  legendSvg.append("g").attr("transform",`translate(0,${legendH})`).call(legendAxis);

  // populate country filter
  const filter = d3.select("#countryFilter");
  filter.selectAll("option.country").data(["All countries"].concat(countries)).enter()
    .append("option").attr("class","country").attr("value", d=>d==="All countries"?"all":d).text(d=>d);

  filter.on("change", function(){
    const val = this.value;
    if(val==="all"){
      y.domain(countries);
      g.selectAll("rect").transition().duration(400)
        .attr("y", d=>y(d.country))
        .attr("height", y.bandwidth())
        .style("opacity",1);
      g.select("g").call(d3.axisLeft(y));
    } else {
      y.domain([val]);
      g.selectAll("rect").transition().duration(400)
        .attr("y", d=>y(d.country))
        .attr("height", y.bandwidth())
        .style("opacity", d=> d.country===val?1:0.15);
      g.select("g").call(d3.axisLeft(y));
    }
  });

  // color scheme changer
  d3.select("#colorScheme").on("change", function(){
    const name = this.value;
    const interp = d3[name] || d3.interpolateBlues;
    // update gradient stops
    linearGradient.selectAll("stop").remove();
    linearGradient.append("stop").attr("offset","0%").attr("stop-color", interp(0));
    linearGradient.append("stop").attr("offset","100%").attr("stop-color", interp(1));
    legendSvg.select("rect").style("fill","url(#gradient)");
    // update cell colors
    const newScale = d3.scaleSequential().domain([0,maxVal]).interpolator(interp);
    g.selectAll(".cell").transition().duration(400).attr("fill", d=>newScale(d.value));
  });

});
