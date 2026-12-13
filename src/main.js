import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';
import './styles/heights.css';
import './styles/dish.css';
import './styles/model3d.css';
import './styles/table.css';
import './styles/overlays.css';
import './styles/responsive.css';

import { initSidebar } from './views/sidebar.js';
import { initDetails } from './views/details.js';
import { initSide } from './views/side.js';
import { initHeights } from './views/heights.js';
import { initDish } from './views/dish.js';
import { initModel } from './views/model3d.js';
import { initTable } from './views/table.js';
import { initChrome } from './views/chrome.js';

initSidebar();
initDetails();
initSide();
initHeights();
initDish();
initTable();
initChrome();
initModel();
