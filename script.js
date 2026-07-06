

class GoogleCloneApplication {
    constructor() {
        this.activeQuery = "";
        this.currentPage = 1;
        this.itemsPerPage = 10; // Increased to 10 for a true Google feel
        this.initDOMConnections();
        this.bindGlobalActionListeners();
    }

    initDOMConnections() {
        this.dom = {
            body: document.body,
            themeBtn: document.getElementById('theme-btn'),
            homeView: document.getElementById('home-view'),
            resultsView: document.getElementById('results-view'),
            homeWrapper: document.getElementById('home-wrapper'),
            resultsWrapper: document.getElementById('results-wrapper'),
            homeSuggestions: document.getElementById('home-suggestions'),
            resultsSuggestions: document.getElementById('results-suggestions'),
            metrics: document.getElementById('metrics-output'),
            hitsContainer: document.getElementById('hits-target-container'),
            pagination: document.getElementById('pagination-target'),
            brandReturn: document.getElementById('brand-return'),
            luckyBtn: document.getElementById('lucky-btn'),
            inputs: document.querySelectorAll('.core-query-input'),
            triggers: document.querySelectorAll('.execution-trigger')
        };
    }

    bindGlobalActionListeners() {
        // Theme Toggler
        this.dom.themeBtn.addEventListener('click', () => {
            const theme = this.dom.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            this.dom.body.setAttribute('data-theme', theme);
        });

        // Search trigger mappings
        this.dom.inputs.forEach(input => {
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') this.executeLiveSearch(event.target.value);
            });
        });

        this.dom.triggers.forEach(btn => {
            btn.addEventListener('click', () => {
                const activeInput = document.querySelector('.core-query-input').value;
                this.executeLiveSearch(activeInput);
            });
        });

        this.dom.brandReturn.addEventListener('click', () => {
            this.dom.inputs.forEach(el => el.value = "");
            this.dom.resultsView.classList.add('hidden');
            this.dom.homeView.classList.remove('hidden');
        });
    }

    
    async executeLiveSearch(queryText) {
        if (!queryText.trim()) return;
        this.activeQuery = queryText;

        // Sync visual input fields
        this.dom.inputs.forEach(el => el.value = queryText);

        
        this.dom.homeView.classList.add('hidden');
        this.dom.resultsView.classList.remove('hidden');
        this.dom.hitsContainer.innerHTML = '<p style="color: var(--goog-muted)">Searching the live web...</p>';

        const startTime = performance.now();

        try {
            
            const targetApiUrl = `https://duckduckgo.com{encodeURIComponent(queryText)}&format=json&skip_disambig=1`;
            
            const serverResponse = await fetch(targetApiUrl);
            const data = await serverResponse.json();
            
            const processingTime = ((performance.now() - startTime) / 1000).toFixed(2);
            
            
            const rawTopics = data.RelatedTopics || [];
            const compiledWebResults = [];

            rawTopics.forEach(item => {
                // If it's a standard text result
                if (item.Text && item.FirstURL) {
                    compiledWebResults.push({
                        title: item.Text.split(' - ')[0] || queryText,
                        url: item.FirstURL,
                        snippet: item.Text
                    });
                } 
                // If it's a nested sub-topic array category
                else if (item.Topics) {
                    item.Topics.forEach(subItem => {
                        if (subItem.Text && subItem.FirstURL) {
                            compiledWebResults.push({
                                title: subItem.Text.split(' - ')[0] || queryText,
                                url: subItem.FirstURL,
                                snippet: subItem.Text
                            });
                        }
                    });
                }
            });
            
            this.dom.metrics.textContent = `About ${compiledWebResults.length} live results (${processingTime} seconds)`;
            
            // Check for a top-level abstract definition card (Google Instant Answer box style)
            if (data.AbstractText) {
                this.renderInstantAnswerBox(data.AbstractSource, data.AbstractText, data.AbstractURL);
            }
            
            this.renderLiveWebHits(compiledWebResults);

        } catch (error) {
            console.error("Search API Connection Error:", error);
            this.dom.hitsContainer.innerHTML = `
                <div style="padding: 20px 0; color: #d93025;">
                    <h3>Network Retrieval Timeout</h3>
                    <p>Browser security blocks or request caps prevented data sync. Click below to view live results directly on the web index instead:</p>
                    <a href="https://duckduckgo.com{encodeURIComponent(queryText)}" target="_blank" class="goog-btn" style="display:inline-block; margin-top:15px; text-decoration:none; line-height:34px;">Open Direct Live Search</a>
                </div>`;
        }
    }

    
    renderInstantAnswerBox(source, text, url) {
        const infoCard = document.createElement('div');
        infoCard.style.cssText = "background:var(--goog-accent-bg); border:1px solid var(--goog-border); padding:20px; border-radius:8px; margin-bottom:25px;";
        infoCard.innerHTML = `
            <div style="font-size:12px; color:var(--goog-muted); text-transform:uppercase; margin-bottom:5px;">Featured Snapshot from ${source}</div>
            <p style="font-size:16px; margin-bottom:10px;">${text}</p>
            <a href="${url}" target="_blank" style="color:var(--goog-link); text-decoration:none;">Read full documentation →</a>
        `;
        this.dom.hitsContainer.prepend(infoCard);
    }

    
    renderLiveWebHits(resultsArray) {
        this.dom.hitsContainer.innerHTML = '';

        if (resultsArray.length === 0) {
            this.dom.hitsContainer.innerHTML = `<p>No live web matches found for your query.</p>`;
            return;
        }

        resultsArray.forEach(item => {
            // Only process standard web links, filter out random files or empty entries
            if (!item.title || !item.url) return;

            const block = document.createElement('article');
            block.className = 'result-node';
            
            
            const cleanSnippet = item.content || item.snippet || "No description available for this website.";

            block.innerHTML = `
                <div class="result-meta-row">
                    <span>${item.url.substring(0, 80)}</span>
                </div>
                <a href="${item.url}" class="result-anchor" target="_blank" rel="noopener noreferrer">${item.title}</a>
                <p class="result-snippet">${cleanSnippet}</p>
            `;
            this.dom.hitsContainer.appendChild(block);
        });
    }
}

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
    new GoogleCloneApplication();
});
