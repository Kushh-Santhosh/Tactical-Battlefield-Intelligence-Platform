import React, { useEffect, useRef } from 'react';
import { useSystem } from '../context/SystemContext';

export const RadarSweep: React.FC = () => {
  const { detections } = useSystem();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sweepAngleRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 250;
      canvas.height = canvas.parentElement?.clientHeight || 250;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Static seed for friendly simulated units on radar
    const friendlyUnits = [
      { id: 'F-01', angle: 45, radius: 0.35, label: 'BTR-80' },
      { id: 'F-02', angle: 220, radius: 0.6, label: 'M1A2' },
      { id: 'F-03', angle: 110, radius: 0.75, label: 'HUMVEE' }
    ];

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const cX = width / 2;
      const cY = height / 2;
      const maxRadius = Math.min(cX, cY) - 15;

      // Draw background radar rings
      ctx.strokeStyle = 'rgba(0, 255, 102, 0.1)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const r = maxRadius * (i / 4);
        ctx.beginPath();
        ctx.arc(cX, cY, r, 0, Math.PI * 2);
        ctx.stroke();

        // Rings label
        ctx.fillStyle = 'rgba(0, 255, 102, 0.4)';
        ctx.font = '8px Share Tech Mono';
        ctx.fillText(`${(i * 500)}m`, cX + r - 25, cY - 4);
      }

      // Draw axis crosshairs
      ctx.strokeStyle = 'rgba(0, 255, 102, 0.15)';
      ctx.beginPath();
      ctx.moveTo(cX - maxRadius, cY);
      ctx.lineTo(cX + maxRadius, cY);
      ctx.moveTo(cX, cY - maxRadius);
      ctx.lineTo(cX, cY + maxRadius);
      ctx.stroke();

      // Draw sweep beam
      const sweepAngle = sweepAngleRef.current;
      const sweepRad = (sweepAngle * Math.PI) / 180;
      
      const grad = ctx.createRadialGradient(cX, cY, 0, cX, cY, maxRadius);
      grad.addColorStop(0, 'rgba(0, 255, 102, 0.05)');
      grad.addColorStop(1, 'rgba(0, 255, 102, 0.15)');

      // Draw trailing wedge
      ctx.fillStyle = 'rgba(0, 255, 102, 0.04)';
      ctx.beginPath();
      ctx.moveTo(cX, cY);
      ctx.arc(cX, cY, maxRadius, sweepRad - 0.5, sweepRad, false);
      ctx.closePath();
      ctx.fill();

      // Draw sweep edge line
      ctx.strokeStyle = 'rgba(0, 255, 102, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cX, cY);
      ctx.lineTo(
        cX + maxRadius * Math.cos(sweepRad),
        cY + maxRadius * Math.sin(sweepRad)
      );
      ctx.stroke();

      // Plot Friendly Units (Blue)
      friendlyUnits.forEach(f => {
        const rad = (f.angle * Math.PI) / 180;
        const x = cX + maxRadius * f.radius * Math.cos(rad);
        const y = cY + maxRadius * f.radius * Math.sin(rad);

        // Dot
        ctx.fillStyle = 'rgba(59, 130, 246, 0.8)'; // Blue friendly
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();

        // Ring
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(59, 130, 246, 0.7)';
        ctx.font = '8px Share Tech Mono';
        ctx.fillText(`${f.id}:${f.label}`, x + 8, y + 2);
      });

      // Plot Tracked Detections (Red / Yellow depending on target class)
      detections.forEach(det => {
        if (det.status === 'LOST') return;

        // Convert camera position coordinates (bbox center) to polar angle
        // Map bbox center [x, y] to polar coordinates
        const xCenter = (det.bbox[0] + det.bbox[2]) / 2;
        const yCenter = (det.bbox[1] + det.bbox[3]) / 2;

        // Project relative to center
        const angleOffset = (xCenter - 0.5) * 60; // field of view 60 degrees
        const distanceRatio = det.distance / 2500; // max distance range is 2500m
        
        // Calculate coordinate on radar (looking down 180 degrees)
        const rad = ((180 + angleOffset) * Math.PI) / 180;
        const radius = Math.min(0.95, distanceRatio) * maxRadius;

        const x = cX + radius * Math.cos(rad);
        const y = cY + radius * Math.sin(rad);

        // Blip style based on target type
        const isCivilian = det.vehicle_type === 'Civilian Vehicle';
        const color = isCivilian ? 'rgba(245, 158, 11, 0.8)' : 'rgba(239, 68, 68, 0.85)'; // Yellow for civilian, red for military targets
        const ringColor = isCivilian ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)';

        // Draw blip dot
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Draw target sweep outline
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();

        // Draw heading line
        const headRad = (det.heading * Math.PI) / 180;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 12 * Math.cos(headRad), y + 12 * Math.sin(headRad));
        ctx.stroke();

        // ID tag text
        ctx.fillStyle = color;
        ctx.font = '8px Share Tech Mono';
        ctx.fillText(`TID-${det.tracking_id}`, x + 10, y - 4);
        ctx.fillText(`${Math.round(det.speed)}kmh`, x + 10, y + 6);
      });

      // Update sweep angle
      sweepAngleRef.current = (sweepAngleRef.current + 1.2) % 360;
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [detections]);

  return (
    <div className="w-full h-full min-h-[220px] flex items-center justify-center relative p-2">
      <canvas ref={canvasRef} className="max-w-full max-h-full"></canvas>
      <div className="absolute top-2 left-2 text-[8px] font-mono text-tactical-bright/50">
        RADAR BAND: X-SWEEP | FREQ: 9.4 GHz
      </div>
      <div className="absolute bottom-2 right-2 text-[8px] font-mono text-tactical-bright/50">
        RANGE MATRIX: 2.5 KM
      </div>
    </div>
  );
};
