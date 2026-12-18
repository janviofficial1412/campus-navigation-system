import { initializeRouteSearch } from './routing.js';
import { startNavigation } from './gps.js';

// Initialize the campus navigation application
document.addEventListener("DOMContentLoaded", () => {

    initializeRouteSearch(startNavigation);

    console.log("LDCE Campus Navigation System initialized!");

});