import React, { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { 
  Activity, TrendingUp, BarChart2, Database, Cpu, Send, 
  Terminal, Settings, AlertCircle, ThumbsUp, ThumbsDown, 
  Minus, RefreshCw, Search, ChevronRight, Play, CheckCircle
} from "lucide-react";
import { Chart, registerables } from "chart.js";

// Register Chart.js elements
Chart.register(...registerables);
// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// Local fallback data in case the Flask backend is not running
const FALLBACK_POSTS = [
  { id: 1, username: "@tech_guru", content: "Just got my new iPhone 16 Pro and the camera control button is actually elite! 😍 #Apple #iPhone16", topic: "iPhone 16", sentiment: "positive", compound_score: 0.82, timestamp: "2026-07-08 14:22:10", likes: 342, retweets: 48 },
  { id: 2, username: "@politics_now", content: "Honestly, both candidates are awful. This election is a complete circus. 😡 #Election2024 #politics", topic: "Election2024", sentiment: "negative", compound_score: -0.76, timestamp: "2026-07-08 15:45:00", likes: 890, retweets: 215 },
  { id: 3, username: "@cinephile_99", content: "Omg the new Marvel movie was an absolute masterpiece! The CGI and cameos were insane! 😱🎬 #MCU", topic: "New Marvel Movie", sentiment: "positive", compound_score: 0.91, timestamp: "2026-07-08 16:10:32", likes: 1205, retweets: 320 },
  { id: 4, username: "@weather_track", content: "Weather forecast says 50% chance of light showers in the afternoon. Bring an umbrella. #weather", topic: "Local Weather", sentiment: "neutral", compound_score: 0.0, timestamp: "2026-07-08 17:30:15", likes: 12, retweets: 1 },
  { id: 5, username: "@gadget_guy", content: "No 120Hz on the base iPhone 16 in 2024 is actually a joke. Do not buy this garbage. #Apple", topic: "iPhone 16", sentiment: "negative", compound_score: -0.68, timestamp: "2026-07-08 18:05:40", likes: 156, retweets: 22 },
  { id: 6, username: "@democracy_watch", content: "The turnout at the early voting stations is incredible! Democracy in action is beautiful. 🇺🇸", topic: "Election2024", sentiment: "positive", compound_score: 0.85, timestamp: "2026-07-08 19:15:12", likes: 512, retweets: 110 },
  { id: 7, username: "@movie_buff", content: "Save your money. The new Marvel movie is generic, boring, and full of terrible CGI. 🤢 #MCU", topic: "New Marvel Movie", sentiment: "negative", compound_score: -0.72, timestamp: "2026-07-08 20:40:05", likes: 410, retweets: 68 },
  { id: 8, username: "@sky_watcher", content: "Absolutely beautiful weather today! Perfect day for a walk in the park. ☀️🕶️ #Sunny", topic: "Local Weather", sentiment: "positive", compound_score: 0.88, timestamp: "2026-07-08 21:00:00", likes: 98, retweets: 14 },
  { id: 9, username: "@apple_fanboy", content: "Honestly the new Ultramarine color looks stunning in person. So glad I picked this one! 🔥", topic: "iPhone 16", sentiment: "positive", compound_score: 0.79, timestamp: "2026-07-08 22:30:55", likes: 210, retweets: 30 },
  { id: 10, username: "@citizen_joe", content: "Inflation is ruining the economy and neither party has a real plan. Utterly disappointed. 👎", topic: "Election2024", sentiment: "negative", compound_score: -0.65, timestamp: "2026-07-08 23:12:40", likes: 730, retweets: 180 }
];

export default function App() {
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState(null);
  const [trending, setTrending] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState("All");
  const [customText, setCustomText] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiStatus, setApiStatus] = useState("connecting"); // connecting, online, offline
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // References for GSAP
  const containerRef = useRef(null);
  const navbarRef = useRef(null);
  const heroRef = useRef(null);
  const featuresRef = useRef(null);
  const philosophyRef = useRef(null);
  const protocolRef = useRef(null);
  const dashboardRef = useRef(null);
  const chartCanvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  // API base URL
  const API_URL = "/api"; // same origin; vite.config.js proxies it in development

  // 1. Fetch Backend Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setApiStatus("connecting");
        // Try fetching posts from Flask
        const postsRes = await fetch(`${API_URL}/posts${selectedTopic !== "All" ? `?topic=${encodeURIComponent(selectedTopic)}` : ""}`);
        if (!postsRes.ok) throw new Error("Posts fetch failed");
        const postsData = await postsRes.json();
        
        // Fetch stats
        const statsRes = await fetch(`${API_URL}/stats`);
        if (!statsRes.ok) throw new Error("Stats fetch failed");
        const statsData = await statsRes.json();

        // Fetch trending
        const trendingRes = await fetch(`${API_URL}/trending`);
        if (!trendingRes.ok) throw new Error("Trending fetch failed");
        const trendingData = await trendingRes.json();

        setPosts(postsData);
        setStats(statsData);
        setTrending(trendingData);
        setApiStatus("online");
      } catch (err) {
        console.warn("Backend not running or returned error. Falling back to local data.", err);
        setApiStatus("offline");
        
        // Compute stats locally for fallback
        const filteredFallback = selectedTopic === "All" 
          ? FALLBACK_POSTS 
          : FALLBACK_POSTS.filter(p => p.topic === selectedTopic);
        
        const counts = { positive: 0, neutral: 0, negative: 0 };
        const breakdown = {};
        
        FALLBACK_POSTS.forEach(p => {
          counts[p.sentiment]++;
          if (!breakdown[p.topic]) {
            breakdown[p.topic] = { total: 0, positive: 0, neutral: 0, negative: 0 };
          }
          breakdown[p.topic][p.sentiment]++;
          breakdown[p.topic].total++;
        });

        setPosts(filteredFallback);
        setStats({
          total: FALLBACK_POSTS.length,
          sentiment_counts: counts,
          topic_breakdown: breakdown
        });
        setTrending({
          hashtags: [
            { hashtag: "#Apple", count: 2 },
            { hashtag: "#MCU", count: 2 },
            { hashtag: "#Election2024", count: 2 },
            { hashtag: "#iPhone16", count: 1 },
            { hashtag: "#politics", count: 1 },
            { hashtag: "#Sunny", count: 1 },
            { hashtag: "#weather", count: 1 }
          ],
          keywords: [
            { keyword: "movie", count: 2 },
            { keyword: "camera", count: 1 },
            { keyword: "button", count: 1 },
            { keyword: "election", count: 1 },
            { keyword: "democracy", count: 1 },
            { keyword: "weather", count: 1 }
          ]
        });
      }
    };

    fetchData();
  }, [selectedTopic, refreshTrigger]);

  // 2. Render Chart.js
  useEffect(() => {
    if (!stats || !chartCanvasRef.current) return;

    // Destroy old chart if exists
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = chartCanvasRef.current.getContext("2d");
    
    // Extract labels and data
    const labels = ["Positive", "Neutral", "Negative"];
    const dataValues = [
      stats.sentiment_counts.positive,
      stats.sentiment_counts.neutral,
      stats.sentiment_counts.negative
    ];

    chartInstanceRef.current = new Chart(ctx, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [{
          label: "Post Counts",
          data: dataValues,
          backgroundColor: [
            "#4CAF50", // Green for positive
            "#9E9E9E", // Gray for neutral
            "#E63B2E"  // Signal Red for negative
          ],
          borderColor: "#111111",
          borderWidth: 2,
          barThickness: 40
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          x: {
            grid: {
              color: "rgba(17, 17, 17, 0.15)"
            },
            ticks: {
              font: {
                family: "Space Mono",
                size: 12
              },
              color: "#111111"
            }
          },
          y: {
            grid: {
              color: "rgba(17, 17, 17, 0.15)"
            },
            ticks: {
              font: {
                family: "Space Mono",
                size: 12
              },
              color: "#111111"
            },
            beginAtZero: true
          }
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [stats]);

  // 3. Navbar scroll listener
  useEffect(() => {
    const handleScroll = () => {
      if (!navbarRef.current) return;
      if (window.scrollY > 100) {
        navbarRef.current.classList.add("bg-[#F5F3EE]/80", "backdrop-blur-xl", "border", "border-dark/10", "shadow-sm");
        navbarRef.current.classList.remove("py-6");
        navbarRef.current.classList.add("py-4");
      } else {
        navbarRef.current.classList.remove("bg-[#F5F3EE]/80", "backdrop-blur-xl", "border", "border-dark/10", "shadow-sm");
        navbarRef.current.classList.add("py-6");
        navbarRef.current.classList.remove("py-4");
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 4. GSAP animations lifecycle
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero animations
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".hero-line-1", { y: 40, opacity: 0, duration: 0.8, delay: 0.2 })
        .from(".hero-line-2", { y: 40, opacity: 0, duration: 1 }, "-=0.6")
        .from(".hero-cta", { y: 20, opacity: 0, duration: 0.6 }, "-=0.4");

      // Features section ScrollTrigger
      gsap.from(".feature-card", {
        scrollTrigger: {
          trigger: featuresRef.current,
          start: "top 75%",
          toggleActions: "play none none none"
        },
        y: 60,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: "power3.out"
      });

      // Philosophy Section ScrollTrigger
      gsap.from(".philosophy-word", {
        scrollTrigger: {
          trigger: philosophyRef.current,
          start: "top 70%",
          end: "bottom 70%",
          toggleActions: "play none none none"
        },
        y: 30,
        opacity: 0,
        duration: 0.6,
        stagger: 0.04,
        ease: "power2.out"
      });

      // Protocol section - Pinned Stacking Cards
      const cards = gsap.utils.toArray(".protocol-card");
      cards.forEach((card, index) => {
        if (index === cards.length - 1) return; // skip last card
        
        ScrollTrigger.create({
          trigger: card,
          start: "top top",
          pin: true,
          pinSpacing: false,
          end: () => `+=${window.innerHeight}`,
          onUpdate: (self) => {
            // scale and fade effect as card goes underneath
            const progress = self.progress;
            gsap.set(card, {
              scale: 1 - progress * 0.1,
              filter: `blur(${progress * 20}px)`,
              opacity: 1 - progress * 0.5
            });
          }
        });
      });

    }, containerRef);

    return () => ctx.revert();
  }, []);

  // 5. Card Interaction 1: Diagnostic Shuffler React Logic
  const [shufflerArray, setShufflerArray] = useState([
    { id: 1, label: "API ENDPOINT", val: "GET /api/posts", status: "200 OK", latency: "12ms" },
    { id: 2, label: "LEXICON SEED", val: "VADER Lexicon v3.2", status: "Initialized", latency: "Active" },
    { id: 3, label: "DATAFRAME CACHE", val: "SQLite3 posts.db", status: "250 Nodes", latency: "0.2ms" }
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setShufflerArray(prev => {
        const arr = [...prev];
        const last = arr.pop();
        arr.unshift(last);
        return arr;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // 6. Card Interaction 2: Telemetry Typewriter React Logic
  const TYPEWRITER_MSGS = [
    "[INGESTION] @tech_guru: Just got my new iPhone 16 Pro and the camera button is elite! 😍 #Apple (Sentiment: positive, score: 0.82)",
    "[INGESTION] @politics_now: Debate was absolute trash. Shouting and personal insults. 😡 (Sentiment: negative, score: -0.76)",
    "[INGESTION] @sky_watcher: Temperature is expected to drop slightly after sunset. (Sentiment: neutral, score: 0.0)"
  ];
  const [typewriterText, setTypewriterText] = useState("");
  const [msgIndex, setMsgIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timer;
    const currentMsg = TYPEWRITER_MSGS[msgIndex];
    
    if (isDeleting) {
      timer = setTimeout(() => {
        setTypewriterText(prev => prev.slice(0, -1));
        setCharIndex(prev => prev - 1);
      }, 15);
    } else {
      timer = setTimeout(() => {
        setTypewriterText(currentMsg.slice(0, charIndex + 1));
        setCharIndex(prev => prev + 1);
      }, 35);
    }

    if (!isDeleting && charIndex === currentMsg.length) {
      // Pause at full text
      timer = setTimeout(() => setIsDeleting(true), 3000);
    } else if (isDeleting && typewriterText === "") {
      setIsDeleting(false);
      setCharIndex(0);
      setMsgIndex(prev => (prev + 1) % TYPEWRITER_MSGS.length);
    }

    return () => clearTimeout(timer);
  }, [typewriterText, charIndex, isDeleting, msgIndex]);

  // 7. Card Interaction 3: Cursor Protocol Scheduler React/CSS Logic
  const [schedulerStep, setSchedulerStep] = useState(0); // 0: enter, 1: click cell, 2: save button, 3: fade out
  const [activeCell, setActiveCell] = useState(null);

  useEffect(() => {
    const runScheduler = () => {
      // Phase 0: Start, cursor moves to cell (Wednesday = index 3)
      setSchedulerStep(0);
      setActiveCell(null);

      // Phase 1: Click cell after 1.5s
      setTimeout(() => {
        setSchedulerStep(1);
        setActiveCell(3); // highlight Wednesday
      }, 1500);

      // Phase 2: Move to Save Button after 3.2s
      setTimeout(() => {
        setSchedulerStep(2);
      }, 3200);

      // Phase 3: Click Save & fade out after 4.5s
      setTimeout(() => {
        setSchedulerStep(3);
      }, 4500);
    };

    runScheduler();
    const interval = setInterval(runScheduler, 6000);
    return () => clearInterval(interval);
  }, []);

  // 8. Custom Analyzer API Call
  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!customText.trim()) return;

    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const res = await fetch(`${API_URL}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ text: customText })
      });

      if (!res.ok) throw new Error("Analysis failed");
      const data = await res.json();
      setAnalysisResult(data);
      // Trigger database refresh so custom query instantly appears in the table
      setRefreshTrigger(p => p + 1);
    } catch (err) {
      console.warn("Backend API offline. Scoring locally with heuristic fallback.", err);
      // Run local fallback scoring
      const textLower = customText.toLowerCase();
      const posWords = ["love", "best", "great", "awesome", "amazing", "hype", "good", "perfect", "cool", "🔥", "😍", "👍", "❤️"];
      const negWords = ["hate", "worst", "terrible", "bad", "waste", "disappointed", "trash", "garbage", "broken", "😡", "👎", "😢"];
      
      const posCount = posWords.reduce((acc, w) => acc + (textLower.includes(w) ? 1 : 0), 0);
      const negCount = negWords.reduce((acc, w) => acc + (textLower.includes(w) ? 1 : 0), 0);
      
      let score = (posCount + negCount) === 0 ? 0.0 : (posCount - negCount) / Math.max(posCount + negCount, 1);
      
      // Simple JS sarcasm checker for fallback
      const sarcasticMarkers = ["#sarcasm", "#sarcastic", "#irony", "#yeahright", "/s", "🙄", "😒", "wow, just wow"];
      const isSarcastic = sarcasticMarkers.some(m => textLower.includes(m)) || 
                          (["oh great", "so happy", "so thrilled", "best upgrade"].some(phrase => textLower.includes(phrase)) && 
                           ["broken", "lag", "expensive", "fail", "drain", "ruined", "overprice"].some(word => textLower.includes(word)));
                           
      if (isSarcastic) {
        if (score > 0) score = -score;
        else if (score === 0) score = -0.5;
        else score = Math.max(score - 0.2, -1.0);
      }
      
      const sentiment = score > 0.05 ? "positive" : score < -0.05 ? "negative" : "neutral";

      const newFallbackPost = {
        id: Date.now(),
        username: "@live_demo",
        content: customText,
        topic: "Custom Query",
        sentiment: sentiment,
        compound_score: round(score, 2),
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        likes: 0,
        retweets: 0
      };
      
      // Push to fallback array and reload
      FALLBACK_POSTS.unshift(newFallbackPost);

      setAnalysisResult({
        text: customText,
        sentiment: sentiment,
        compound_score: round(score, 2),
        sarcasm_detected: isSarcastic
      });
      
      setRefreshTrigger(p => p + 1);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const round = (val, dec) => {
    return Math.round(val * Math.pow(10, dec)) / Math.pow(10, dec);
  };

  return (
    <div ref={containerRef} className="relative min-h-screen bg-[#F5F3EE] overflow-hidden text-[#111111]">
      
      {/* A. NAVBAR ("The Floating Island") */}
      <nav 
        ref={navbarRef}
        className="fixed top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-6xl py-6 px-8 rounded-premium-lg border border-transparent transition-all duration-300 flex items-center justify-between z-50 transition-all duration-300"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#E63B2E] flex items-center justify-center font-bold text-[#F5F3EE] rounded-sm text-sm">S</div>
          <span className="font-sans font-bold tracking-tight text-lg">SENTIMENT.SYS</span>
        </div>
        
        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-8 font-mono text-xs uppercase tracking-widest font-semibold text-dark/70">
          <a href="#hero" className="link-lift hover:text-dark">SYSTEM</a>
          <a href="#features" className="link-lift hover:text-dark">METRICS</a>
          <a href="#protocol" className="link-lift hover:text-dark">PIPELINE</a>
          <a href="#console" className="link-lift hover:text-dark">CONSOLE</a>
        </div>

        {/* CTA Button in Navbar */}
        <a 
          href="#console"
          className="btn-premium border-2 border-dark bg-dark text-[#F5F3EE] font-mono text-xs tracking-wider px-5 py-2.5 rounded-full uppercase font-bold"
        >
          <span className="btn-slide bg-[#E63B2E]"></span>
          Run Console
        </a>
      </nav>

      {/* B. HERO SECTION ("The Opening Shot") */}
      <section 
        id="hero" 
        ref={heroRef}
        className="relative h-[100dvh] w-full flex items-end justify-start bg-cover bg-center overflow-hidden"
        style={{ 
          backgroundImage: `url('https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=1920')`, 
        }}
      >
        {/* Dark primary-to-black gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/60 to-transparent"></div>
        <div className="absolute inset-0 bg-dark/20"></div>

        <div className="relative w-[90%] max-w-6xl mx-auto px-4 pb-20 md:pb-28 flex flex-col items-start z-10">
          <div className="font-mono text-xs font-bold text-[#E63B2E] uppercase tracking-[0.25em] mb-4">
            [ BRUTALIST SIGNAL PROTOCOL ]
          </div>
          
          <h1 className="flex flex-col text-left m-0 font-sans tracking-tight leading-none text-[#F5F3EE]">
            <span className="hero-line-1 text-5xl md:text-7xl font-extrabold uppercase">
              DECODE the
            </span>
            <span className="hero-line-2 hero-drama-ital text-7xl md:text-[8rem] font-drama italic text-[#E63B2E] mt-2 block lowercase">
              Social Signal.
            </span>
          </h1>

          <div className="hero-cta mt-10 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <a 
              href="#console" 
              className="btn-premium bg-[#E63B2E] text-[#F5F3EE] px-8 py-4 rounded-full font-mono text-xs uppercase tracking-wider font-bold shadow-lg"
            >
              <span className="btn-slide bg-dark"></span>
              Connect Live Feed
            </a>
            
            <div className="flex items-center gap-2 px-4 py-2 border border-[#F5F3EE]/30 rounded-full font-mono text-xs text-[#F5F3EE]/80">
              <span className={`w-2.5 h-2.5 rounded-full ${apiStatus === 'online' ? 'bg-green-500 animate-pulse' : apiStatus === 'connecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`}></span>
              Status: {apiStatus.toUpperCase()}
            </div>
          </div>
        </div>
      </section>

      {/* C. FEATURES ("Interactive Functional Artifacts") */}
      <section id="features" ref={featuresRef} className="py-32 px-4 bg-[#F5F3EE] border-t border-dark/10 relative">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Card 1: Diagnostic Shuffler */}
            <div className="feature-card bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-8 flex flex-col justify-between min-h-[350px] shadow-sm relative overflow-hidden">
              <div>
                <span className="font-mono text-xs text-dark/50 uppercase tracking-widest">[ VALUE PROTOCOL 01 ]</span>
                <h3 className="font-sans font-extrabold text-2xl uppercase mt-4">Simple Flask API</h3>
                <p className="font-mono text-xs text-dark/70 mt-2">A streamlined REST architecture optimized for instant client data delivery.</p>
              </div>

              {/* Shuffler Widget */}
              <div className="relative h-24 mt-8 flex items-center justify-center">
                {shufflerArray.map((item, idx) => (
                  <div 
                    key={item.id}
                    className="absolute w-full bg-[#F5F3EE] border border-dark rounded-xl p-4 shadow-sm transition-all duration-500 ease-out"
                    style={{
                      transform: `translateY(${idx * 12}px) scale(${1 - idx * 0.05})`,
                      zIndex: 10 - idx,
                      opacity: 1 - idx * 0.25
                    }}
                  >
                    <div className="flex justify-between items-center text-[10px] font-mono text-dark/50 mb-1">
                      <span>{item.label}</span>
                      <span className="text-[#E63B2E]">{item.latency}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs font-bold text-dark">{item.val}</span>
                      <span className="bg-[#E63B2E]/10 border border-[#E63B2E]/30 text-[#E63B2E] font-mono text-[9px] px-1.5 py-0.5 rounded">
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2: Telemetry Typewriter */}
            <div className="feature-card bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-8 flex flex-col justify-between min-h-[350px] shadow-sm relative">
              <div>
                <span className="font-mono text-xs text-dark/50 uppercase tracking-widest">[ VALUE PROTOCOL 02 ]</span>
                <h3 className="font-sans font-extrabold text-2xl uppercase mt-4">SQLite Datastore</h3>
                <p className="font-mono text-xs text-dark/70 mt-2">Stores ~250 mock posts with emojis, slang, hashtags and timestamps.</p>
              </div>

              {/* Telemetry Stream */}
              <div className="mt-8 bg-dark rounded-xl p-4 min-h-[120px] flex flex-col justify-between font-mono text-[10px] text-green-400 border border-dark relative overflow-hidden">
                <div className="flex justify-between items-center border-b border-green-950 pb-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                    <span className="text-white/60">LIVE STREAM</span>
                  </div>
                  <span className="text-white/40">DB_NODE_0</span>
                </div>
                <div className="flex-1 leading-relaxed text-left">
                  {typewriterText}
                  <span className="inline-block w-1.5 h-3 bg-[#E63B2E] ml-1 animate-pulse"></span>
                </div>
              </div>
            </div>

            {/* Card 3: Cursor Protocol Scheduler */}
            <div className="feature-card bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-8 flex flex-col justify-between min-h-[350px] shadow-sm relative">
              <div>
                <span className="font-mono text-xs text-dark/50 uppercase tracking-widest">[ VALUE PROTOCOL 03 ]</span>
                <h3 className="font-sans font-extrabold text-2xl uppercase mt-4">VADER Lexicon</h3>
                <p className="font-mono text-xs text-dark/70 mt-2">Rule-based lexicon analyzer processing raw tokens and emoji weighting.</p>
              </div>

              {/* Interactive Scheduler Widget */}
              <div className="mt-8 bg-[#F5F3EE] border border-dark rounded-xl p-4 relative min-h-[120px]">
                <div className="text-[10px] font-mono text-dark/50 mb-2 text-left">GRID_CLASSIFIER_MATRIX:</div>
                <div className="grid grid-cols-7 gap-1 font-mono text-[10px]">
                  {["S", "M", "T", "W", "T", "F", "S"].map((day, idx) => (
                    <div 
                      key={idx}
                      className={`h-7 border border-dark/20 rounded flex items-center justify-center font-bold transition-all duration-300 ${
                        activeCell === idx ? "bg-[#E63B2E] text-white border-[#E63B2E] scale-95" : "bg-[#E8E4DD] text-dark/60"
                      }`}
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex justify-between items-center">
                  <span className="text-[9px] font-mono text-dark/50">PROTOCOL_STATE: ACTIVE</span>
                  <div className={`px-3 py-1 border border-dark bg-dark text-[#F5F3EE] font-mono text-[9px] rounded transition-all duration-300 ${
                    schedulerStep === 2 ? "bg-[#E63B2E] border-[#E63B2E] scale-95" : ""
                  }`}>
                    EXECUTE
                  </div>
                </div>

                {/* Animated SVG Cursor */}
                <svg 
                  className="absolute pointer-events-none transition-all duration-1000 ease-in-out"
                  style={{
                    width: "14px",
                    height: "14px",
                    // Stage animation coordinates
                    top: schedulerStep === 0 ? "55px" : schedulerStep === 1 ? "42px" : schedulerStep === 2 ? "85px" : "110px",
                    left: schedulerStep === 0 ? "10px" : schedulerStep === 1 ? "120px" : schedulerStep === 2 ? "160px" : "200px",
                    opacity: schedulerStep === 3 ? 0 : 1,
                    transform: schedulerStep === 1 ? "scale(0.85)" : "scale(1)"
                  }}
                  viewBox="0 0 24 24"
                >
                  <path fill="#111111" stroke="#F5F3EE" strokeWidth="2" d="M4.5,3v15.2l3.9-3.9l3.1,7.2l2.7-1.2l-3.1-7.2h6.9L4.5,3z"/>
                </svg>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* D. PHILOSOPHY ("The Manifesto") */}
      <section 
        id="manifesto" 
        ref={philosophyRef} 
        className="py-36 px-4 bg-[#111111] text-[#F5F3EE] relative overflow-hidden"
      >
        {/* Parallax texture low opacity */}
        <div 
          className="absolute inset-0 opacity-15 bg-cover bg-center mix-blend-overlay"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200')` }}
        ></div>

        <div className="relative max-w-4xl mx-auto flex flex-col items-center justify-center text-center">
          <span className="font-mono text-xs text-[#E63B2E] uppercase tracking-[0.2em] mb-8 font-bold">
            [ ARCHITECTURAL MANIFESTO ]
          </span>

          <p className="font-mono text-sm md:text-base text-[#F5F3EE]/60 max-w-xl mb-6">
            {"Most social platforms focus on: superficial vanity metrics.".split(" ").map((word, i) => (
              <span key={i} className="philosophy-word inline-block mr-1">{word}</span>
            ))}
          </p>

          <h2 className="font-sans text-3xl md:text-5xl font-extrabold tracking-tight max-w-3xl leading-snug uppercase">
            {"We focus on: deep algorithmic ".split(" ").map((word, i) => (
              <span key={i} className="philosophy-word inline-block mr-2">{word}</span>
            ))}
            <span className="philosophy-word font-drama italic text-[#E63B2E] lowercase block md:inline">
              sentiment signal.
            </span>
          </h2>
        </div>
      </section>

      {/* E. PROTOCOL ("Sticky Stacking Archive") */}
      <section id="protocol" ref={protocolRef} className="relative bg-[#111111]">
        
        {/* Card 1 */}
        <div className="protocol-card min-h-screen w-full flex items-center justify-center bg-[#E8E4DD] border-b border-dark/20 text-[#111111]">
          <div className="max-w-6xl w-full px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div>
              <span className="font-mono text-sm text-dark/40 font-bold">STEP 01</span>
              <h2 className="font-sans text-4xl md:text-6xl font-extrabold uppercase mt-4 mb-6">INGESTION</h2>
              <p className="font-mono text-xs md:text-sm text-dark/70 leading-relaxed">
                Harvesting mock streams from SQLite archives. Replicating real-world platform noise and metadata feeds.
              </p>
            </div>
            <div className="flex justify-center">
              {/* Animation 1: Rotating Motif (Concentric brutalist gear/circles) */}
              <div className="relative w-64 h-64 border-2 border-dashed border-dark/30 rounded-full flex items-center justify-center animate-[spin_20s_linear_infinite]">
                <div className="absolute w-48 h-48 border-2 border-dark rounded-full flex items-center justify-center">
                  <div className="absolute w-32 h-32 border border-dashed border-dark/40 rounded-full"></div>
                  <div className="w-16 h-16 bg-[#E63B2E] rounded-sm"></div>
                </div>
                <div className="absolute top-0 w-3 h-3 bg-dark"></div>
                <div className="absolute bottom-0 w-3 h-3 bg-dark"></div>
                <div className="absolute left-0 w-3 h-3 bg-dark"></div>
                <div className="absolute right-0 w-3 h-3 bg-dark"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="protocol-card min-h-screen w-full flex items-center justify-center bg-[#F5F3EE] border-b border-dark/20 text-[#111111]">
          <div className="max-w-6xl w-full px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div>
              <span className="font-mono text-sm text-dark/40 font-bold">STEP 02</span>
              <h2 className="font-sans text-4xl md:text-6xl font-extrabold uppercase mt-4 mb-6">ANALYSIS</h2>
              <p className="font-mono text-xs md:text-sm text-dark/70 leading-relaxed">
                Parsing text nodes through natural language models. Calculating polarity offsets and emoji weighting matrices.
              </p>
            </div>
            <div className="flex justify-center w-full">
              {/* Animation 2: Laser Line Scanning Grid */}
              <div className="relative w-64 h-48 bg-[#E8E4DD] border-2 border-dark rounded-2xl overflow-hidden flex flex-col justify-between p-4">
                <div className="grid grid-cols-6 gap-2 w-full">
                  {Array.from({ length: 24 }).map((_, i) => (
                    <div key={i} className="h-4 bg-dark/10 rounded-sm"></div>
                  ))}
                </div>
                {/* Scanner Laser */}
                <div className="absolute left-0 w-full h-1 bg-[#E63B2E] shadow-[0_0_10px_#E63B2E] animate-[bounce_3s_infinite_ease-in-out]"></div>
                <div className="font-mono text-[9px] text-dark/50 flex justify-between border-t border-dark/10 pt-2">
                  <span>SCAN_PROTOCOL: VADER</span>
                  <span>RATE: 99.8%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="protocol-card min-h-screen w-full flex items-center justify-center bg-[#E8E4DD] text-[#111111]">
          <div className="max-w-6xl w-full px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div>
              <span className="font-mono text-sm text-dark/40 font-bold">STEP 03</span>
              <h2 className="font-sans text-4xl md:text-6xl font-extrabold uppercase mt-4 mb-6">SYNTHESIS</h2>
              <p className="font-mono text-xs md:text-sm text-dark/70 leading-relaxed">
                Mapping historical trends and keyword distributions. Serving high-fidelity Rest API payloads.
              </p>
            </div>
            <div className="flex justify-center w-full">
              {/* Animation 3: Pulsing Waveform (EKG stroke animation) */}
              <div className="w-64 h-32 bg-dark rounded-2xl border-2 border-dark flex items-center justify-center p-4 overflow-hidden relative">
                <svg className="w-full h-full" viewBox="0 0 100 50">
                  <path 
                    fill="none" 
                    stroke="#E63B2E" 
                    strokeWidth="2" 
                    strokeDasharray="200" 
                    strokeDashoffset="200"
                    d="M0,25 L30,25 L35,10 L40,40 L45,25 L50,25 L53,18 L56,32 L60,25 L100,25"
                    className="animate-[dash_2s_linear_infinite]"
                    style={{
                      animationName: 'dash',
                      animationTimingFunction: 'linear',
                      animationIterationCount: 'infinite'
                    }}
                  />
                </svg>
                {/* CSS styles injected inline for stroke animation */}
                <style>{`
                  @keyframes dash {
                    to {
                      stroke-dashoffset: 0;
                    }
                  }
                `}</style>
                <div className="absolute bottom-2 left-4 font-mono text-[8px] text-green-400">SYS_WAVEFORM: OUTPUT_BUFFER</div>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* F. LIVE CONTROL CONSOLE (dashboard section) */}
      <section id="console" ref={dashboardRef} className="py-32 px-4 bg-[#F5F3EE] border-t border-dark/15">
        <div className="max-w-6xl mx-auto">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between border-b-2 border-dark pb-6 mb-12">
            <div>
              <span className="font-mono text-xs font-bold text-[#E63B2E] tracking-wider uppercase">[ SYSTEM ENGINE ]</span>
              <h2 className="font-sans text-3xl md:text-5xl font-extrabold uppercase mt-2">Live Control Console</h2>
            </div>
            
            <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 border border-dark rounded-full bg-[#E8E4DD] font-mono text-xs">
                <span className={`w-2 h-2 rounded-full ${apiStatus === 'online' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                {apiStatus === 'online' ? 'BACKEND ONLINE' : 'LOCAL FALLBACK'}
              </div>
              <button 
                onClick={() => setRefreshTrigger(p => p + 1)}
                className="p-2 border-2 border-dark rounded-full bg-[#E8E4DD] hover:bg-dark hover:text-[#F5F3EE] transition-all duration-200"
                title="Refresh Database Nodes"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* COLUMN 1: LIVE SENTIMENT ANALYZER */}
            <div className="bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-6 lg:col-span-2 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-dark/60 border-b border-dark/10 pb-3 mb-4">
                  <Terminal size={14} className="text-[#E63B2E]" />
                  <span>POST /api/analyze</span>
                </div>
                <h3 className="font-sans font-extrabold text-xl uppercase mb-3">Live Custom Classifier</h3>
                <p className="font-mono text-xs text-dark/70 mb-6">Type custom strings below to run natural language sentiment predictions.</p>

                <form onSubmit={handleAnalyze} className="space-y-4">
                  <textarea
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Enter social post content..."
                    className="w-full h-32 border-2 border-dark bg-[#F5F3EE] p-4 font-sans text-sm focus:outline-none focus:ring-1 focus:ring-[#E63B2E] rounded-2xl resize-none"
                    maxLength={280}
                  ></textarea>

                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[10px] text-dark/50">{customText.length}/280 chars</span>
                    <button
                      type="submit"
                      disabled={isAnalyzing || !customText.trim()}
                      className="btn-premium bg-dark text-[#F5F3EE] font-mono text-xs px-6 py-3 rounded-full font-bold disabled:opacity-50"
                    >
                      <span className="btn-slide bg-[#E63B2E]"></span>
                      {isAnalyzing ? "Processing..." : "ANALYZE TEXT"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Analyzer Results Panel */}
              {analysisResult && (
                <div className="mt-8 bg-[#F5F3EE] border-2 border-dark rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1 text-left">
                    <div className="text-[10px] font-mono text-dark/50 uppercase">Analyzed Node</div>
                    <p className="font-sans text-sm mt-1 italic font-medium">"{analysisResult.text}"</p>
                    {analysisResult.sarcasm_detected && (
                      <div className="text-[9px] font-mono text-[#E63B2E] bg-[#E63B2E]/10 border border-[#E63B2E]/30 rounded px-2 py-0.5 mt-2 inline-flex items-center gap-1 font-bold">
                        ⚠️ SARCASM DETECTED & ADJUSTED
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[9px] font-mono text-dark/50 uppercase">Score (Compound)</div>
                      <div className="font-mono text-lg font-extrabold">{analysisResult.compound_score}</div>
                    </div>

                    <div className={`px-4 py-2 border-2 border-dark font-mono text-xs font-extrabold rounded-xl flex items-center gap-1.5 uppercase ${
                      analysisResult.sentiment === 'positive' ? 'bg-green-100 text-green-700 border-green-800' :
                      analysisResult.sentiment === 'negative' ? 'bg-red-100 text-red-700 border-red-800' :
                      'bg-gray-100 text-gray-700 border-gray-800'
                    }`}>
                      {analysisResult.sentiment === 'positive' && <ThumbsUp size={12} />}
                      {analysisResult.sentiment === 'negative' && <ThumbsDown size={12} />}
                      {analysisResult.sentiment === 'neutral' && <Minus size={12} />}
                      {analysisResult.sentiment}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* COLUMN 2: ANALYTICS VISUALIZER (Chart.js) */}
            <div className="bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-dark/60 border-b border-dark/10 pb-3 mb-4">
                  <BarChart2 size={14} className="text-[#E63B2E]" />
                  <span>GET /api/stats</span>
                </div>
                <h3 className="font-sans font-extrabold text-xl uppercase mb-3">Topic Polarity Distribution</h3>
                <p className="font-mono text-xs text-dark/70 mb-6">Aggregated dataset metrics across current topic selections.</p>
              </div>

              {/* Chart.js Container */}
              <div className="relative h-48 w-full flex items-center justify-center bg-[#F5F3EE] border border-dark rounded-2xl p-2">
                <canvas ref={chartCanvasRef}></canvas>
              </div>

              {/* Stats Counters */}
              {stats && (
                <div className="grid grid-cols-3 gap-2 text-center mt-6">
                  <div className="bg-green-100 border border-green-800/20 py-2 rounded-xl">
                    <span className="font-mono text-[9px] text-green-700 font-bold block uppercase">Positive</span>
                    <span className="font-mono text-sm font-extrabold text-green-800">{stats.sentiment_counts.positive}</span>
                  </div>
                  <div className="bg-gray-200 border border-gray-800/10 py-2 rounded-xl">
                    <span className="font-mono text-[9px] text-gray-600 block uppercase">Neutral</span>
                    <span className="font-mono text-sm font-extrabold text-gray-800">{stats.sentiment_counts.neutral}</span>
                  </div>
                  <div className="bg-red-100 border border-red-800/20 py-2 rounded-xl">
                    <span className="font-mono text-[9px] text-red-700 font-bold block uppercase">Negative</span>
                    <span className="font-mono text-sm font-extrabold text-red-800">{stats.sentiment_counts.negative}</span>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* LOWER DASHBOARD: DATABASE VIEW & FILTER */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
            
            {/* DATA TABLE (Posts filter and table view) */}
            <div className="bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-6 lg:col-span-2 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-dark/10 pb-3 mb-6 gap-3">
                  <div className="flex items-center gap-2 font-mono text-xs text-dark/60">
                    <Database size={14} className="text-[#E63B2E]" />
                    <span>GET /api/posts</span>
                  </div>
                  
                  {/* Topic Selector Filter */}
                  <div className="flex items-center gap-2">
                    <label className="font-mono text-[10px] text-dark/50 font-bold uppercase">Filter Topic:</label>
                    <select
                      value={selectedTopic}
                      onChange={(e) => setSelectedTopic(e.target.value)}
                      className="border border-dark bg-[#F5F3EE] font-mono text-[11px] px-3 py-1 focus:outline-none rounded-lg"
                    >
                      <option value="All">All Topics</option>
                      <option value="iPhone 16">iPhone 16</option>
                      <option value="Election2024">Election2024</option>
                      <option value="New Marvel Movie">New Marvel Movie</option>
                      <option value="Local Weather">Local Weather</option>
                      <option value="Custom Query">Custom Queries</option>
                    </select>
                  </div>
                </div>

                <h3 className="font-sans font-extrabold text-xl uppercase mb-1">Raw Post Node Database</h3>
                <p className="font-mono text-xs text-dark/70 mb-6">Displaying real-time posts matching filter queries.</p>

                {/* Posts Table */}
                <div className="overflow-x-auto max-h-[350px] overflow-y-auto border border-dark rounded-2xl bg-[#F5F3EE]">
                  <table className="w-full border-collapse font-sans text-xs text-left">
                    <thead className="sticky top-0 bg-dark text-[#F5F3EE] font-mono text-[10px] uppercase tracking-wider">
                      <tr>
                        <th className="p-3 border-r border-dark/10">Username</th>
                        <th className="p-3 border-r border-dark/10">Post Content</th>
                        <th className="p-3 border-r border-dark/10">Topic</th>
                        <th className="p-3 text-center">Sentiment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {posts.length > 0 ? (
                        posts.map((post) => (
                          <tr key={post.id} className="border-b border-dark/10 hover:bg-dark/5 transition-all duration-100">
                            <td className="p-3 border-r border-dark/10 font-mono font-bold text-[#E63B2E]">{post.username}</td>
                            <td className="p-3 border-r border-dark/10 max-w-[250px] break-words">{post.content}</td>
                            <td className="p-3 border-r border-dark/10 font-mono text-[10px]">{post.topic}</td>
                            <td className="p-3 text-center">
                              <span className={`inline-block font-mono text-[10px] font-bold px-2 py-1 border rounded uppercase ${
                                post.sentiment === 'positive' ? 'bg-green-100 text-green-700 border-green-700/30' :
                                post.sentiment === 'negative' ? 'bg-red-100 text-red-700 border-red-700/30' :
                                'bg-gray-200 text-gray-600 border-gray-700/20'
                              }`}>
                                {post.sentiment}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="p-8 text-center font-mono text-dark/50">
                            No matching nodes loaded in sqlite_index.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* TRENDING CARD (Keywords and Hashtags) */}
            <div className="bg-[#E8E4DD] border-2 border-dark rounded-premium-md p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-dark/60 border-b border-dark/10 pb-3 mb-4">
                  <TrendingUp size={14} className="text-[#E63B2E]" />
                  <span>GET /api/trending</span>
                </div>
                <h3 className="font-sans font-extrabold text-xl uppercase mb-3">Trending Metrics</h3>
                <p className="font-mono text-xs text-dark/70 mb-6">Frequency distributions of hashtags and keywords parsed from posts.</p>
                
                {trending ? (
                  <div className="space-y-6">
                    {/* Hashtags list */}
                    <div>
                      <div className="font-mono text-[10px] text-dark/50 uppercase font-bold mb-3 border-b border-dark/5 pb-1">Top Hashtags</div>
                      <div className="flex flex-wrap gap-2">
                        {trending.hashtags.slice(0, 6).map((tag, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 px-3 py-1 bg-[#F5F3EE] border border-dark rounded-full font-mono text-xs">
                            <span className="text-[#E63B2E] font-bold">{tag.hashtag}</span>
                            <span className="text-dark/40 font-bold">({tag.count})</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Keywords list */}
                    <div>
                      <div className="font-mono text-[10px] text-dark/50 uppercase font-bold mb-3 border-b border-dark/5 pb-1">Frequent Words</div>
                      <div className="space-y-2">
                        {trending.keywords.slice(0, 5).map((word, idx) => (
                          <div key={idx} className="flex justify-between items-center font-mono text-xs bg-[#F5F3EE] p-2 border border-dark rounded-xl">
                            <span className="font-bold text-dark">{word.keyword}</span>
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-dark/10 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-[#E63B2E]" 
                                  style={{ width: `${(word.count / trending.keywords[0].count) * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-dark/50 font-bold">{word.count}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="font-mono text-xs text-dark/50 p-4 text-center">Loading trend tables...</div>
                )}
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* G. FOOTER */}
      <footer className="bg-[#111111] text-[#F5F3EE] pt-24 pb-12 px-6 rounded-t-premium-lg relative overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 pb-16 border-b border-[#F5F3EE]/10">
            
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 bg-[#E63B2E] flex items-center justify-center font-bold text-[#F5F3EE] rounded-sm text-sm">S</div>
                <span className="font-sans font-bold tracking-tight text-xl text-white">SENTIMENT.SYS</span>
              </div>
              <p className="font-mono text-xs text-[#F5F3EE]/55 leading-relaxed max-w-sm">
                A high-fidelity academic project mapping and classifying custom social media text nodes. Compiled with React 19, GSAP 3, and Python Flask.
              </p>
            </div>

            <div>
              <div className="font-mono text-[10px] text-[#E63B2E] uppercase font-bold tracking-widest mb-6">PROJECT ARCHIVE</div>
              <ul className="space-y-3 font-mono text-xs text-[#F5F3EE]/70">
                <li><a href="#hero" className="hover:text-white transition-all duration-200">System Root</a></li>
                <li><a href="#features" className="hover:text-white transition-all duration-200">Metrics Protocol</a></li>
                <li><a href="#protocol" className="hover:text-white transition-all duration-200">Pipeline Pipeline</a></li>
                <li><a href="#console" className="hover:text-white transition-all duration-200">Console Core</a></li>
              </ul>
            </div>

            <div>
              <div className="font-mono text-[10px] text-[#E63B2E] uppercase font-bold tracking-widest mb-6">ENVIRONMENT INFO</div>
              <ul className="space-y-3 font-mono text-xs text-[#F5F3EE]/70">
                <li>Server: Flask WSGI</li>
                <li>Database: SQLite3</li>
                <li>Language: Python 3 / JS</li>
                <li>Host: Vercel serverless</li>
              </ul>
            </div>

          </div>

          <div className="pt-12 flex flex-col md:flex-row md:items-center justify-between font-mono text-[10px] text-[#F5F3EE]/40 gap-4">
            <span>© 2026 SENTIMENT.SYS. LICENSED FOR ACADEMIC EVALUATION.</span>
            
            {/* System Operational Pulse */}
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <span className="font-bold text-[#F5F3EE]/60">SYSTEM OPERATIONAL STATUS: 100%</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
