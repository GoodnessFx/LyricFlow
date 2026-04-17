import * as THREE from 'three';

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x030303, 0.04);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 10;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Elegant lighting setup
const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambientLight);

const light1 = new THREE.PointLight(0x4422ff, 80, 50);
light1.position.set(5, 5, 5);
scene.add(light1);

const light2 = new THREE.PointLight(0xff3366, 80, 50);
light2.position.set(-5, -5, 5);
scene.add(light2);

const light3 = new THREE.PointLight(0x22ffff, 60, 50);
light3.position.set(0, 0, 2);
scene.add(light3);

// Create soft, elegant abstract shapes
const geometry = new THREE.SphereGeometry(3.5, 64, 64);
const material = new THREE.MeshPhysicalMaterial({
    color: 0x111111,
    metalness: 0.7,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    transmission: 0.2,
});

const orbs = [];
for(let i = 0; i < 3; i++) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.x = (Math.random() - 0.5) * 8;
    mesh.position.y = (Math.random() - 0.5) * 8;
    mesh.position.z = (Math.random() - 0.5) * 4 - 3;
    scene.add(mesh);
    orbs.push({
        mesh,
        ox: mesh.position.x,
        oy: mesh.position.y,
        speed: Math.random() * 0.0015 + 0.0005,
        offset: Math.random() * Math.PI * 2
    });
}

let mouseX = 0;
let mouseY = 0;
document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

let targetBeatScale = 1;
let currentBeatScale = 1;

function animate(time) {
    requestAnimationFrame(animate);

    // Smooth orb motion
    orbs.forEach((orb, i) => {
        orb.mesh.position.x = orb.ox + Math.sin(time * orb.speed + orb.offset) * 2.5;
        orb.mesh.position.y = orb.oy + Math.cos(time * orb.speed + orb.offset) * 2.5;
        orb.mesh.rotation.x += 0.001;
        orb.mesh.rotation.y += 0.002;
        
        // Apply beat scale pulse
        orb.mesh.scale.setScalar(currentBeatScale);
    });

    // Gentle camera drift + parallax
    camera.position.x += (mouseX * 1.5 - camera.position.x) * 0.02;
    camera.position.y += (-mouseY * 1.5 - camera.position.y) * 0.02;
    camera.lookAt(scene.position);

    // Decay the beat pulse
    currentBeatScale += (targetBeatScale - currentBeatScale) * 0.08;
    targetBeatScale = Math.max(1, targetBeatScale - 0.01);

    renderer.render(scene, camera);
}

animate(0);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// WebSocket Sync for Lyrics
const ws = new WebSocket(`ws://${window.location.host}`);
const container = document.getElementById('lyrics-container');

let lyricsData = [];

ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    
    if (data.type === 'init') {
        lyricsData = data.lyrics;
        container.innerHTML = '';
        lyricsData.forEach((line, index) => {
            const el = document.createElement('div');
            el.className = 'lyric-line';
            el.id = `line-${index}`;
            el.innerText = line.text;
            container.appendChild(el);
        });
    } else if (data.type === 'line') {
        const index = data.index;
        
        // Pulse the background on line change
        targetBeatScale = 1.05;

        document.querySelectorAll('.lyric-line').forEach((el, i) => {
            el.className = 'lyric-line'; // Reset classes
            
            if (i === index) el.classList.add('lyric-current');
            else if (i === index - 1) el.classList.add('lyric-past-1');
            else if (i === index - 2) el.classList.add('lyric-past-2');
            else if (i === index + 1) el.classList.add('lyric-future-1');
            else if (i === index + 2) el.classList.add('lyric-future-2');
        });
    }
};