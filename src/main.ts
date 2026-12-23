import {createApp} from 'vue'
import './style.css'
import './stage.css'
import './jump'
import App from './App.vue'
import { keepPlace } from './restore'

const restore = keepPlace()
createApp(App).mount('#app')
restore()
