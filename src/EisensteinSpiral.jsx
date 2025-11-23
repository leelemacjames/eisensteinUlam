import React, { useState, useEffect, useRef } from 'react';

const EisensteinSpiral = () => {
  const [start, setStart] = useState(1);
  const [end, setEnd] = useState(1000);
  const [zoom, setZoom] = useState(1);
  const [showNumbers, setShowNumbers] = useState(false);
  const [onlyEisenstein, setOnlyEisenstein] = useState(false);
  const [onlyNonEisenstein, setOnlyNonEisenstein] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const isPrime = (n) => {
    if (n <= 1) return false;
    if (n <= 3) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    let i = 5;
    while (i * i <= n) {
      if (n % i === 0 || n % (i + 2) === 0) return false;
      i += 6;
    }
    return true;
  };

  const isEisensteinPrime = (n) => {
    if (!isPrime(n)) return false;
    if (n === 3) return true;
    return n % 3 === 2;
  };

  const classifyPrime = (n) => {
    if (!isPrime(n)) return { type: null, isEisenstein: false };
    
    const isEisen = isEisensteinPrime(n);
    let baseType = null;
    
    if (n === 2) {
      baseType = 'special';
    } else if (n % 4 === 1) {
      baseType = 'fermat';
    } else if (n % 4 === 3) {
      baseType = 'gauss';
    }
    
    return { type: baseType, isEisenstein: isEisen };
  };

  const axialToPixel = (q, r, size = 1) => {
    const x = size * (q + r * 0.5);
    const y = size * (r * (Math.sqrt(3) / 2));
    return { x, y };
  };

  const generateHexWalk = function* (maxSteps) {
    let q = 0, r = 0;
    yield { q, r };
    let count = 1;
    const directions = [
      [1, 0], [0, 1], [-1, 1],
      [-1, 0], [0, -1], [1, -1]
    ];
    let layer = 1;
    
    while (count < maxSteps) {
      q += directions[0][0];
      r += directions[0][1];
      count++;
      yield { q, r };
      if (count >= maxSteps) break;
      
      const rotatedDirs = [...directions.slice(1), directions[0]];
      for (let i = 0; i < rotatedDirs.length; i++) {
        const steps = i > 0 ? layer : layer - 1;
        for (let j = 0; j < steps; j++) {
          q += rotatedDirs[i][0];
          r += rotatedDirs[i][1];
          count++;
          yield { q, r };
          if (count >= maxSteps) return;
        }
      }
      layer++;
    }
  };

  const buildSpiral = (s, e) => {
    const walker = generateHexWalk(e);
    const spiral = [];
    let currentN = 1;
    
    for (const { q, r } of walker) {
      if (currentN >= s && currentN <= e) {
        const classification = classifyPrime(currentN);
        
        let shouldInclude = true;
        
        if (onlyEisenstein || onlyNonEisenstein) {
          if (isPrime(currentN)) {
            shouldInclude = 
              (onlyEisenstein && classification.isEisenstein) ||
              (onlyNonEisenstein && !classification.isEisenstein);
          } else {
            shouldInclude = true;
          }
        }
        
        if (shouldInclude) {
          spiral.push({
            q, r, n: currentN, 
            ...classification
          });
        }
      }
      currentN++;
      if (currentN > e) break;
    }
    return spiral;
  };

  useEffect(() => {
    if (end > 1000 && showNumbers) {
      setShowNumbers(false);
    }
  }, [end, showNumbers]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const spiral = buildSpiral(start, end);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const baseSize = 4 * zoom;

    ctx.strokeStyle = 'rgba(128, 128, 128, 0.2)';
    ctx.lineWidth = 2;
    const maxRadius = Math.min(canvas.width, canvas.height) / 2;
    const directions = [
      [1, 0], [0, 1], [-1, 1],
      [-1, 0], [0, -1], [1, -1]
    ];
    
    directions.forEach(([dq, dr]) => {
      const scale = maxRadius / baseSize;
      const { x: dx, y: dy } = axialToPixel(dq * scale, dr * scale, baseSize);
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + dx, centerY + dy);
      ctx.stroke();
      
      const angle = Math.atan2(dy, dx);
      const arrowSize = 10;
      ctx.beginPath();
      ctx.moveTo(centerX + dx, centerY + dy);
      ctx.lineTo(
        centerX + dx - arrowSize * Math.cos(angle - Math.PI / 6),
        centerY + dy - arrowSize * Math.sin(angle - Math.PI / 6)
      );
      ctx.moveTo(centerX + dx, centerY + dy);
      ctx.lineTo(
        centerX + dx - arrowSize * Math.cos(angle + Math.PI / 6),
        centerY + dy - arrowSize * Math.sin(angle + Math.PI / 6)
      );
      ctx.stroke();
    });

    spiral.forEach(({ q, r, n, type, isEisenstein }) => {
      const { x, y } = axialToPixel(q, r, baseSize);
      const px = centerX + x;
      const py = centerY + y;

      if (isEisenstein) {
        const haloColor = type === 'fermat' 
          ? 'rgba(65, 105, 225, 0.25)' 
          : type === 'gauss'
          ? 'rgba(135, 206, 235, 0.25)'
          : 'rgba(255, 165, 0, 0.25)';
        
        ctx.fillStyle = haloColor;
        ctx.beginPath();
        ctx.arc(px, py, 4.5 * zoom, 0, 2 * Math.PI);
        ctx.fill();
      }

      let color;
      if (isEisenstein) {
        if (type === 'fermat') color = '#4169E1';
        else if (type === 'gauss') color = '#87CEEB';
        else color = '#FFA500';
      } else if (type) {
        if (type === 'fermat') color = '#8B0000';
        else if (type === 'gauss') color = '#FFB6C1';
        else color = '#D3D3D3';
      } else {
        color = '#E5E7EB';
      }

      const pointSize = isEisenstein ? 2.2 * zoom : type ? 1.8 * zoom : 1.3 * zoom;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, pointSize, 0, 2 * Math.PI);
      ctx.fill();

      if (showNumbers && end <= 1000 && zoom > 0.3) {
        const baseFontSize = 4;
        const fontSize = Math.max(2, baseFontSize * zoom);
        
        if (fontSize >= 2) {
          ctx.fillStyle = color;
          ctx.font = `${isEisenstein ? 'bold ' : ''}${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(n, px, py);
        }
      }
    });

  }, [start, end, zoom, showNumbers, onlyEisenstein, onlyNonEisenstein]);

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const baseSize = 4 * zoom;

    const spiral = buildSpiral(start, end);
    let closest = null;
    let minDist = Infinity;

    spiral.forEach(({ q, r, n, type, isEisenstein }) => {
      const { x, y } = axialToPixel(q, r, baseSize);
      const px = centerX + x;
      const py = centerY + y;
      const dist = Math.sqrt((px - clickX) ** 2 + (py - clickY) ** 2);
      
      if (dist < 10 * zoom && dist < minDist) {
        minDist = dist;
        closest = { n, type, isEisenstein };
      }
    });

    setSelectedNumber(closest);
  };

  const getTypeDescription = (n, type, isEisenstein) => {
    if (!type) return 'Composite';
    
    let description = '';
    
    if (isEisenstein) {
      description = `Eisenstein Prime (${n} ≡ 2 mod 3)`;
      if (type === 'fermat') {
        description += ` - Fermat-type (4n+1, ${n} ≡ 5 mod 12)`;
      } else if (type === 'gauss') {
        description += ` - Gaussian-type (4n+3, ${n} ≡ 11 mod 12)`;
      }
    } else {
      if (type === 'fermat') {
        description = `Non-Eisenstein Prime (4n+1, ${n} ≡ 1 mod 12)`;
      } else if (type === 'gauss') {
        description = `Non-Eisenstein Prime (4n+3, ${n} ≡ 7 mod 12)`;
      } else {
        description = 'Prime (2)';
      }
    }
    
    return description;
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gray-50">
      <div className="bg-white border-b border-gray-200 p-4">
        <h1 className="text-2xl font-bold mb-2">Eisenstein Ulam Spiral</h1>
        <p className="text-sm text-gray-600 mb-4">Click any number to inspect</p>
        
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">START</label>
            <input
              type="number"
              value={start}
              onChange={(e) => setStart(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-24 px-2 py-1 border border-gray-300 rounded"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">END</label>
            <input
              type="number"
              value={end}
              onChange={(e) => setEnd(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-24 px-2 py-1 border border-gray-300 rounded"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">ZOOM</label>
            <input
              type="range"
              min="0.3"
              max="3"
              step="0.1"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="w-32"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showNumbers}
              onChange={(e) => setShowNumbers(e.target.checked)}
              disabled={end > 1000}
              className="w-4 h-4 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <label className={`text-sm font-medium ${end > 1000 ? 'text-gray-400' : ''}`}>
              Show Numbers {end > 1000 ? '(only available for END ≤ 1000)' : ''}
            </label>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyEisenstein}
              onChange={(e) => setOnlyEisenstein(e.target.checked)}
              className="w-4 h-4"
            />
            <label className="text-sm font-medium">Only Eisenstein Primes</label>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyNonEisenstein}
              onChange={(e) => setOnlyNonEisenstein(e.target.checked)}
              className="w-4 h-4"
            />
            <label className="text-sm font-medium">Only Non-Eisenstein Primes</label>
          </div>
        </div>

        {selectedNumber && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p className="font-semibold">Selected: {selectedNumber.n}</p>
            <p className="text-sm">
              {getTypeDescription(selectedNumber.n, selectedNumber.type, selectedNumber.isEisenstein)}
            </p>
          </div>
        )}
      </div>

      <div ref={containerRef} className="flex-1 relative">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="absolute inset-0 cursor-pointer"
        />
      </div>

      <div className="bg-white border-t border-gray-200 p-4">
        <div className="flex flex-col gap-2">
          <div className="font-semibold text-sm mb-1">Eisenstein Primes (p ≡ 2 mod 3):</div>
          <div className="flex flex-wrap gap-4 text-sm ml-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-600"></div>
              <span>Royal Blue: Fermat-type (4n+1, p ≡ 5 mod 12)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-sky-400"></div>
              <span>Sky Blue: Gaussian-type (4n+3, p ≡ 11 mod 12)</span>
            </div>
          </div>
          <div className="font-semibold text-sm mt-2 mb-1">Non-Eisenstein Primes:</div>
          <div className="flex flex-wrap gap-4 text-sm ml-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{backgroundColor: '#8B0000'}}></div>
              <span>Dark Red: 4n+1 (p ≡ 1 mod 12)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-pink-300"></div>
              <span>Light Pink: 4n+3 (p ≡ 7 mod 12)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-300"></div>
              <span>Composite</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EisensteinSpiral;