import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
export default defineConfig({
  plugins:[vue()],base:'/m1/',
  build:{outDir:'../dist/m1',emptyOutDir:true,rollupOptions:{input:{editor:'index.html',uiLab:'ui-lab.html'}}},
  server:{port:5173,strictPort:true,fs:{allow:['..']},proxy:{'/acceptance/editor':'http://127.0.0.1:8787','/api/profile':'http://127.0.0.1:8787'}}
});
