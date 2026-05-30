# ALIVE — Technology Stack

## Backend

### Language
| Technology | Version | Role |
|------------|---------|------|
| Python | 3.x | Primary backend language |

### Web Framework
| Technology | Version | Role |
|------------|---------|------|
| FastAPI | 0.115.5 | Async web framework, routing, middleware |
| uvicorn[standard] | 0.32.1 | ASGI server |
| anyio | 4.7.0 | Async I/O primitives |

### HTTP Client
| Technology | Version | Role |
|------------|---------|------|
| httpx | 0.27.2 | Async HTTP client for Groq API calls |

### Data Validation
| Technology | Version | Role |
|------------|---------|------|
| pydantic | 2.10.3 | Request/response schema validation |

### Configuration
| Technology | Version | Role |
|------------|---------|------|
| python-dotenv | 1.0.1 | Load `.env` file into environment |

### Storage
| Technology | Version | Role |
|------------|---------|------|
| SQLite (stdlib) | — | Persistent memory storage |
| sqlite3 | stdlib | Python SQLite interface |

### NLP (Local, No External Dependencies)
| Technology | Role |
|------------|------|
| Bag-of-words | Text embedding |
| Trigram features | Partial-match sensitivity |
| Cosine similarity | Semantic comparison |
| Regex patterns | Negation, numeric, uncertainty detection |
| Suffix stemming | Token normalization |

### Neural Embeddings (Optional)
| Technology | Version | Role |
|------------|---------|------|
| sentence-transformers | latest | Neural text embeddings (not in requirements.txt) |
| all-MiniLM-L6-v2 | — | Embedding model (384-dim) |

Not installed by default. Falls back to bag-of-words automatically.

---

## AI / Model Layer

### Provider
| Technology | Role |
|------------|------|
| Groq Cloud API | LLM inference (fast, free tier available) |
| `api.groq.com/openai/v1/chat/completions` | OpenAI-compatible endpoint |

### Models (Fallback Chain)
| Model | Role |
|-------|------|
| `llama-3.3-70b-versatile` | Primary model |
| `llama3-70b-8192` | Fallback 1 |
| `llama3-8b-8192` | Fallback 2 |
| `mixtral-8x7b-32768` | Fallback 3 |

### API Parameters
| Parameter | Value |
|-----------|-------|
| Temperature | 0.35 |
| Max tokens | 2048 |
| Timeout | 60 seconds |
| Response format | JSON (parsed from model output) |

---

## Frontend

### Language
| Technology | Version | Role |
|------------|---------|------|
| JavaScript (JSX) | ES2022+ | Frontend language |

### Framework
| Technology | Version | Role |
|------------|---------|------|
| React | 18.3.1 | UI component framework |
| react-dom | 18.3.1 | DOM rendering |

### Build Tool
| Technology | Version | Role |
|------------|---------|------|
| Vite | 5.3.4 | Dev server, HMR, production bundler |
| @vitejs/plugin-react | 4.3.1 | React JSX transform |

### Styling
| Technology | Version | Role |
|------------|---------|------|
| Tailwind CSS | 3.4.6 | Utility-first CSS framework |
| PostCSS | 8.4.39 | CSS processing |
| autoprefixer | 10.4.19 | CSS vendor prefixes |

### UI Libraries
| Technology | Version | Role |
|------------|---------|------|
| lucide-react | 0.400.0 | Icon library (Brain, Send, Database, etc.) |
| clsx | 2.1.1 | Conditional CSS class names |

### Communication
| Technology | Role |
|------------|------|
| Fetch API (native) | HTTP requests to backend |
| JSON | Request/response format |

---

## Infrastructure

### Development
| Technology | Role |
|------------|------|
| Vite dev server | Frontend on `localhost:5173` |
| uvicorn --reload | Backend on `localhost:8000` |

### Production (Planned)
| Technology | Role |
|------------|------|
| Docker | Containerization |
| nginx | Reverse proxy + static file serving |
| gunicorn + uvicorn workers | Production ASGI serving |

---

## Why These Choices?

### FastAPI over Flask/Django
- Native async support (critical for parallel agent calls)
- Automatic OpenAPI docs
- Pydantic integration
- Better performance for I/O-bound workloads

### Groq over OpenAI
- Significantly faster inference (LPU hardware)
- Free tier available
- OpenAI-compatible API (easy to swap)
- LLaMA 3.3 70B is competitive with GPT-4 on reasoning tasks

### SQLite over PostgreSQL
- Zero configuration
- Single file, easy to backup
- Sufficient for single-instance deployment
- Can be swapped for PostgreSQL with minimal code changes

### Bag-of-words over neural embeddings (default)
- Zero additional dependencies
- Instant startup
- Sufficient for the similarity thresholds used (0.16–0.62)
- Neural embeddings available as opt-in upgrade

### React over Vue/Svelte
- Largest ecosystem
- Team familiarity
- Rich component library availability

### Vite over Create React App
- Much faster HMR
- Better build performance
- Modern ESM-first architecture
