"""Single source of truth for skill names, aliases and categories.

Used by the resume extractor, the job-description analyzer, the matcher and
the spaCy layer, so a skill is always spelled (and normalised) one way.
"""
import re

# canonical name -> (category, [aliases (lowercase)])
_TAXONOMY = {
    # Languages
    "Python": ("Languages", ["python", "python3"]),
    "Java": ("Languages", ["java"]),
    "C": ("Languages", ["c programming"]),
    "C++": ("Languages", ["c++", "cpp"]),
    "C#": ("Languages", ["c#", "c sharp"]),
    "JavaScript": ("Languages", ["javascript", "js", "es6", "ecmascript"]),
    "TypeScript": ("Languages", ["typescript"]),
    "Go": ("Languages", ["golang"]),
    "Rust": ("Languages", ["rust"]),
    "PHP": ("Languages", ["php"]),
    "Ruby": ("Languages", ["ruby", "ruby on rails", "rails"]),
    "Swift": ("Languages", ["swift"]),
    "Kotlin": ("Languages", ["kotlin"]),
    "Scala": ("Languages", ["scala"]),
    "R": ("Languages", ["r programming", "rstudio"]),
    "MATLAB": ("Languages", ["matlab"]),
    "Bash": ("Languages", ["bash", "shell scripting", "shell script"]),
    "SQL": ("Languages", ["sql"]),
    "HTML": ("Frontend", ["html", "html5"]),
    "CSS": ("Frontend", ["css", "css3"]),
    # Frontend
    "React": ("Frontend", ["react", "react.js", "reactjs"]),
    "Next.js": ("Frontend", ["next.js", "nextjs"]),
    "Angular": ("Frontend", ["angular", "angularjs"]),
    "Vue.js": ("Frontend", ["vue", "vue.js", "vuejs"]),
    "Svelte": ("Frontend", ["svelte"]),
    "Redux": ("Frontend", ["redux"]),
    "Tailwind CSS": ("Frontend", ["tailwind css", "tailwind"]),
    "Bootstrap": ("Frontend", ["bootstrap"]),
    "Sass": ("Frontend", ["sass", "scss"]),
    "Material UI": ("Frontend", ["material ui", "material-ui", "mui"]),
    "jQuery": ("Frontend", ["jquery"]),
    "Webpack": ("Frontend", ["webpack"]),
    "Vite": ("Frontend", ["vite"]),
    "Framer Motion": ("Frontend", ["framer motion"]),
    "Figma": ("Frontend", ["figma"]),
    # Backend
    "Node.js": ("Backend", ["node.js", "nodejs", "node js"]),
    "Express.js": ("Backend", ["express.js", "express", "expressjs"]),
    "NestJS": ("Backend", ["nestjs", "nest.js"]),
    "Django": ("Backend", ["django"]),
    "Flask": ("Backend", ["flask"]),
    "FastAPI": ("Backend", ["fastapi"]),
    "Spring Boot": ("Backend", ["spring boot", "springboot", "spring framework"]),
    ".NET": ("Backend", [".net", "dotnet", "asp.net"]),
    "Laravel": ("Backend", ["laravel"]),
    "GraphQL": ("Backend", ["graphql"]),
    "REST API": ("Backend", ["rest api", "rest apis", "restful api", "restful apis", "rest", "restful"]),
    "gRPC": ("Backend", ["grpc"]),
    "Microservices": ("Backend", ["microservices", "microservice"]),
    "Socket.io": ("Backend", ["socket.io", "websockets", "websocket"]),
    "JWT": ("Backend", ["jwt", "json web token", "json web tokens"]),
    "OAuth": ("Backend", ["oauth", "oauth2", "oauth 2.0"]),
    "Clerk": ("Backend", ["clerk"]),
    "EmailJS": ("Backend", ["emailjs"]),
    # Databases
    "MySQL": ("Databases", ["mysql"]),
    "PostgreSQL": ("Databases", ["postgresql", "postgres"]),
    "MongoDB": ("Databases", ["mongodb", "mongo db", "mongo"]),
    "Redis": ("Databases", ["redis"]),
    "SQLite": ("Databases", ["sqlite"]),
    "Oracle": ("Databases", ["oracle db", "oracle database"]),
    "SQL Server": ("Databases", ["sql server", "mssql", "ms sql"]),
    "Elasticsearch": ("Databases", ["elasticsearch", "elastic search"]),
    "Cassandra": ("Databases", ["cassandra"]),
    "DynamoDB": ("Databases", ["dynamodb"]),
    "Firebase": ("Databases", ["firebase", "firestore"]),
    "Supabase": ("Databases", ["supabase"]),
    "Prisma": ("Databases", ["prisma"]),
    "Sequelize": ("Databases", ["sequelize"]),
    "SQLAlchemy": ("Databases", ["sqlalchemy"]),
    # Cloud / DevOps
    "AWS": ("Cloud & DevOps", ["aws", "amazon web services"]),
    "Azure": ("Cloud & DevOps", ["azure", "microsoft azure"]),
    "Google Cloud": ("Cloud & DevOps", ["gcp", "google cloud", "google cloud platform"]),
    "Docker": ("Cloud & DevOps", ["docker", "dockerfile", "containerization"]),
    "Kubernetes": ("Cloud & DevOps", ["kubernetes", "k8s"]),
    "Terraform": ("Cloud & DevOps", ["terraform"]),
    "Ansible": ("Cloud & DevOps", ["ansible"]),
    "Jenkins": ("Cloud & DevOps", ["jenkins"]),
    "CI/CD": ("Cloud & DevOps", ["ci/cd", "ci cd", "cicd", "continuous integration", "continuous deployment"]),
    "GitHub Actions": ("Cloud & DevOps", ["github actions"]),
    "Linux": ("Cloud & DevOps", ["linux", "ubuntu", "unix"]),
    "Nginx": ("Cloud & DevOps", ["nginx"]),
    "Vercel": ("Cloud & DevOps", ["vercel"]),
    "Netlify": ("Cloud & DevOps", ["netlify"]),
    "Heroku": ("Cloud & DevOps", ["heroku"]),
    "Kafka": ("Cloud & DevOps", ["kafka", "apache kafka"]),
    "RabbitMQ": ("Cloud & DevOps", ["rabbitmq"]),
    "Prometheus": ("Cloud & DevOps", ["prometheus"]),
    "Grafana": ("Cloud & DevOps", ["grafana"]),
    # Data / ML
    "Machine Learning": ("Data & ML", ["machine learning", "ml"]),
    "Deep Learning": ("Data & ML", ["deep learning"]),
    "Artificial Intelligence": ("Data & ML", ["artificial intelligence", "ai"]),
    "Natural Language Processing": ("Data & ML", ["natural language processing", "nlp"]),
    "Computer Vision": ("Data & ML", ["computer vision", "opencv"]),
    "Generative AI": ("Data & ML", ["generative ai", "genai", "llm", "llms", "large language models"]),
    "TensorFlow": ("Data & ML", ["tensorflow"]),
    "PyTorch": ("Data & ML", ["pytorch"]),
    "Keras": ("Data & ML", ["keras"]),
    "Scikit-learn": ("Data & ML", ["scikit-learn", "scikit learn", "sklearn"]),
    "Pandas": ("Data & ML", ["pandas"]),
    "NumPy": ("Data & ML", ["numpy"]),
    "SciPy": ("Data & ML", ["scipy"]),
    "spaCy": ("Data & ML", ["spacy"]),
    "NLTK": ("Data & ML", ["nltk"]),
    "Hugging Face": ("Data & ML", ["hugging face", "huggingface", "transformers"]),
    "LangChain": ("Data & ML", ["langchain"]),
    "XGBoost": ("Data & ML", ["xgboost"]),
    "Apache Spark": ("Data & ML", ["apache spark", "pyspark", "spark"]),
    "Hadoop": ("Data & ML", ["hadoop"]),
    "Airflow": ("Data & ML", ["airflow", "apache airflow"]),
    "ETL": ("Data & ML", ["etl", "data pipelines", "data pipeline"]),
    "Data Analysis": ("Data & ML", ["data analysis", "data analytics"]),
    "Data Visualization": ("Data & ML", ["data visualization", "data visualisation"]),
    "Statistics": ("Data & ML", ["statistics", "statistical analysis"]),
    "A/B Testing": ("Data & ML", ["a/b testing", "ab testing"]),
    "Matplotlib": ("Data & ML", ["matplotlib"]),
    "Seaborn": ("Data & ML", ["seaborn"]),
    "Jupyter Notebook": ("Data & ML", ["jupyter notebook", "jupyter"]),
    "Tableau": ("Data & ML", ["tableau"]),
    "Power BI": ("Data & ML", ["power bi", "powerbi"]),
    "DAX": ("Data & ML", ["dax"]),
    "Power Query": ("Data & ML", ["power query"]),
    "Excel": ("Data & ML", ["excel", "ms excel", "microsoft excel", "advanced excel"]),
    "Looker": ("Data & ML", ["looker"]),
    "Snowflake": ("Data & ML", ["snowflake"]),
    "BigQuery": ("Data & ML", ["bigquery"]),
    # Computer science / practices
    "Data Structures": ("Fundamentals", ["data structures", "dsa"]),
    "Algorithms": ("Fundamentals", ["algorithms", "algorithm"]),
    "Object-Oriented Programming": ("Fundamentals", ["oop", "oops", "object oriented programming", "object-oriented programming"]),
    "System Design": ("Fundamentals", ["system design"]),
    "Design Patterns": ("Fundamentals", ["design patterns"]),
    "Operating Systems": ("Fundamentals", ["operating systems"]),
    "Computer Networks": ("Fundamentals", ["computer networks", "networking"]),
    "DBMS": ("Fundamentals", ["dbms", "database management systems"]),
    "Agile": ("Practices", ["agile", "scrum", "kanban"]),
    "Test-Driven Development": ("Practices", ["tdd", "test driven development", "test-driven development"]),
    "Unit Testing": ("Practices", ["unit testing", "unit tests"]),
    "Jest": ("Practices", ["jest"]),
    "Pytest": ("Practices", ["pytest"]),
    "Selenium": ("Practices", ["selenium"]),
    "Cypress": ("Practices", ["cypress"]),
    "Postman": ("Practices", ["postman"]),
    "Git": ("Tools", ["git"]),
    "GitHub": ("Tools", ["github"]),
    "GitLab": ("Tools", ["gitlab"]),
    "Jira": ("Tools", ["jira"]),
    "VS Code": ("Tools", ["vs code", "vscode", "visual studio code"]),
    "Salesforce": ("Tools", ["salesforce"]),
    "SAP": ("Tools", ["sap"]),
    "Android": ("Mobile", ["android", "android development"]),
    "iOS": ("Mobile", ["ios", "ios development"]),
    "React Native": ("Mobile", ["react native"]),
    "Flutter": ("Mobile", ["flutter"]),
}

# Aliases that are ordinary English words (or very short) must match with
# this exact capitalisation to avoid false positives ("excel in", "swift
# delivery", "ML" vs "ml" ...). canonical -> exact surface forms.
CASE_SENSITIVE = {
    "Excel": ["Excel", "MS Excel"],
    "Swift": ["Swift"],
    "Ruby": ["Ruby"],
    "Rust": ["Rust"],
    "Machine Learning": ["ML"],
    "Artificial Intelligence": ["AI"],
    "SAP": ["SAP"],
    "REST API": ["REST", "RESTful"],
    "Apache Spark": ["Spark"],
    "Vue.js": ["Vue"],
    "Express.js": ["Express"],
    "Natural Language Processing": ["NLP"],
    "C++": [],
    "Linux": ["Linux", "Ubuntu", "Unix"],
}
_CS_ALIASES = {a.lower() for forms in CASE_SENSITIVE.values() for a in forms}

SKILL_ALIASES = {
    canonical: aliases for canonical, (_cat, aliases) in _TAXONOMY.items()
}
SKILL_CATEGORIES = {c: cat for c, (cat, _a) in _TAXONOMY.items()}


def category_of(skill: str) -> str:
    return SKILL_CATEGORIES.get(skill, "Other")


def _pattern(alias: str) -> str:
    return r"(?<![A-Za-z0-9+#.])" + re.escape(alias) + r"(?![A-Za-z0-9+#]|\.[A-Za-z0-9])"


_COMPILED = []
for _canonical, _aliases in SKILL_ALIASES.items():
    for _alias in _aliases:
        if _alias.lower() in _CS_ALIASES:
            continue  # matched case-sensitively below
        _COMPILED.append((_canonical, re.compile(_pattern(_alias), re.IGNORECASE)))
for _canonical, _forms in CASE_SENSITIVE.items():
    for _form in _forms:
        _COMPILED.append((_canonical, re.compile(_pattern(_form))))


def find_skill_occurrences(text: str):
    """All taxonomy skills found in text with character positions."""
    found = {}
    for canonical, pattern in _COMPILED:
        for m in pattern.finditer(text or ""):
            found[(canonical, m.start(), m.end())] = {
                "skill": canonical, "start": m.start(), "end": m.end(),
            }
    return sorted(found.values(), key=lambda o: o["start"])


def extract_taxonomy_skills(text: str):
    return sorted({o["skill"] for o in find_skill_occurrences(text)})
