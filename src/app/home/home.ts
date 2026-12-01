import { Component, NgZone, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Header } from '../header/header';
import { ProfileCard } from '../profile-card/profile-card';
import { Skills } from '../skills/skills';
import { Footer } from '../footer/footer';
import { Proficiency } from '../proficiency';

@Component({
  selector: 'app-home',
  imports: [Header, ProfileCard, Skills, Footer],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home {

  // ANGULAR SERVICES
  private documentRef = inject(DOCUMENT);
  private zone = inject(NgZone);

  // PERSONAL INFORMATION
  fullName = 'Kitt Angelu P. Dumas';
  location = 'Angeles City, Pampanga';
  email = 'kittdumas@gmail.com';
  phone = '0961 585 9962';

  profile = 'I am a student interested in web development. I enjoy learning new technologies and building useful applications. A simple boy with BIG DREAMS, xoxo';

  // MY SKILLS
  skills = [
    'HTML and CSS',
    'JavaScript',
    'TypeScript',
    'Angular',
    'Git and GitHub'
  ];

  selectedSkill = '';
  selectedSkillDescription = '';

  private readonly skillDescriptions: Record<string, string> = {
    'HTML and CSS': 'I can structure web pages and style them with responsive layouts.',
    'JavaScript': 'I can add interactivity and dynamic behavior to web pages.',
    'TypeScript': 'I use typed JavaScript to write clearer, more maintainable code.',
    'Angular': 'I can build component-based applications using Angular.',
    'Git and GitHub': 'I can track changes and manage code with version control.'
  };

  onSkillSelected(skill: string): void {
    this.selectedSkill = skill;
    this.selectedSkillDescription = this.skillDescriptions[skill] ?? 'This is one of the skills I am developing.';
    this.message = `You selected: ${skill}`;
  }

  // ANGULAR INTERACTION (message shown in the Interaction box)
  message = 'Click any skill above to select it.';
  proficiencies: Proficiency[] = [
    { tool: 'Visual Studio Code', level: 'Advanced' },
    { tool: 'HTML and CSS', level: 'Intermediate' },
    { tool: 'JavaScript', level: 'Intermediate' },
    { tool: 'TypeScript', level: 'Beginner' },
    { tool: 'Angular', level: 'Beginner' },
    { tool: 'Git and GitHub', level: 'Intermediate' },
    { tool: 'Node.js and npm', level: 'Beginner' },
    { tool: 'Angular CLI', level: 'Beginner' }
  ];
  clickCount = 0;

  showMessage() {
    this.clickCount++;

    this.message = `You clicked the button ${this.clickCount} time(s).`;

    this.colorBurst();
  }

  // COLOR EXPLOSION (bursts out of the "Activate surprise" button)
  private colorBurst() {
    const win = this.documentRef.defaultView;

    if (!win || win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const button = this.documentRef.querySelector('.futuristic-button');
    const rect = button?.getBoundingClientRect();
    const originX = rect ? rect.left + rect.width / 2 : win.innerWidth / 2;
    const originY = rect ? rect.top + rect.height / 2 : win.innerHeight / 2;

    const width = win.innerWidth;
    const height = win.innerHeight;
    const dpr = Math.min(win.devicePixelRatio || 1, 2);

    const canvas = this.documentRef.createElement('canvas');
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:100000;';
    this.documentRef.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      canvas.remove();
      return;
    }

    ctx.scale(dpr, dpr);

    const colors = [
      '#ff4fa3', '#ff8f45', '#ffd23f', '#3fdc9c',
      '#5de0ff', '#4f7cff', '#a855f7'
    ];

    const particles = Array.from({ length: 130 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 14;

      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 4 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.4,
        square: Math.random() < 0.45
      };
    });

    const duration = 1900;
    const start = performance.now();

    // Run outside Angular so the animation doesn't trigger change detection
    this.zone.runOutsideAngular(() => {
      const frame = (now: number) => {
        const elapsed = now - start;

        if (elapsed > duration) {
          canvas.remove();
          return;
        }

        const k = elapsed / duration; // 0 -> 1 progress

        ctx.clearRect(0, 0, width, height);

        // Bright flash at the moment of the click
        const flash = Math.max(0, 1 - elapsed / 380);

        if (flash > 0) {
          const radius = 50 + elapsed * 0.8;
          const glow = ctx.createRadialGradient(originX, originY, 0, originX, originY, radius);
          glow.addColorStop(0, `rgba(255, 210, 120, ${flash * 0.85})`);
          glow.addColorStop(0.5, `rgba(255, 79, 163, ${flash * 0.35})`);
          glow.addColorStop(1, 'rgba(255, 79, 163, 0)');

          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(originX, originY, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Two expanding shockwave rings
        const rings = [
          { delay: 0, color: '255, 79, 163' },
          { delay: 120, color: '79, 124, 255' }
        ];

        for (const ring of rings) {
          const t = elapsed - ring.delay;

          if (t > 0 && t < 900) {
            const rk = t / 900;
            ctx.beginPath();
            ctx.arc(originX, originY, 20 + t * 0.95, 0, Math.PI * 2);
            ctx.lineWidth = 6 * (1 - rk) + 1;
            ctx.strokeStyle = `rgba(${ring.color}, ${(1 - rk) * 0.6})`;
            ctx.stroke();
          }
        }

        // Confetti particles
        for (const p of particles) {
          p.vx *= 0.965;
          p.vy = p.vy * 0.965 + 0.35; // drag + gravity
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.spin;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.globalAlpha = Math.max(0, 1 - k * k);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;

          if (p.square) {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        requestAnimationFrame(frame);
      };

      requestAnimationFrame(frame);
    });
  }

  // RANDOM FUN FACTS
  funFacts = [
    'Every expert was once a beginner. Keep learning! ✨',

    'The internet connects billions of people around the world. 🌎',

    'Every line of code is a step toward creating something amazing. 💻',

    'Creativity is intelligence having fun. 🎨',

    'Small progress is still progress. Keep going! 🚀',

    'Your imagination is your most powerful development tool. 💜'
  ];

  currentFact = this.funFacts[0];

  private factIndex = 0;

  surpriseMe() {
    this.factIndex =
      (this.factIndex + 1) % this.funFacts.length;

    this.currentFact = this.funFacts[this.factIndex];
  }
}
