# michaelwang.github.io

<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Alex Smith's résumé and portfolio.">
  <title>Alex Smith | About Me</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #222;
      background: #f5f7fa;
    }

    header, main, footer {
      max-width: 800px;
      margin: auto;
      padding: 24px;
    }

    header {
      padding-top: 60px;
    }

    h1 {
      margin-bottom: 8px;
      font-size: 2.5rem;
    }

    h2 {
      color: #00274c;
    }

    section {
      margin-bottom: 24px;
      padding: 24px;
      background: white;
      border-radius: 10px;
    }

    a {
      color: #005a9c;
      text-underline-offset: 3px;
    }

    a:hover {
      text-decoration-thickness: 3px;
    }

    a:focus-visible {
      outline: 3px solid #005a9c;
      outline-offset: 4px;
    }

    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }

    footer {
      padding-bottom: 40px;
    }
  </style>
</head>

<body>
  <header>
    <h1>Alex Smith</h1>
    <p>Student • Designer • Aspiring Software Developer</p>

    <nav aria-label="Main navigation">
      <a href="#about">About</a>
      <a href="#education">Education</a>
      <a href="#experience">Experience</a>
      <a href="#projects">Projects</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>

  <main>
    <section id="about">
      <h2>About Me</h2>
      <p>
        Hi! I'm Alex, a student interested in technology, design,
        and building useful things. I'm currently looking for
        internship opportunities.
      </p>
    </section>

    <section id="education">
      <h2>Education</h2>
      <h3>University of Michigan</h3>
      <p>B.S. in Computer Science • Expected graduation: 2028</p>
      <p>Relevant coursework: Programming, Data Structures, Web Design</p>
    </section>

    <section id="experience">
      <h2>Experience</h2>
      <h3>Job Title — Organization</h3>
      <p><time datetime="2025-06">June 2025</time> – Present</p>
      <ul>
        <li>Describe something you accomplished.</li>
        <li>Explain your contribution and include measurable results when possible.</li>
      </ul>
    </section>

    <section id="projects">
      <h2>Projects</h2>
      <h3>My First Project</h3>
      <p>
        Describe what you built, the tools you used, and what you learned.
      </p>
      <a href="https://github.com/YOURUSERNAME/PROJECT">
        View project on GitHub
      </a>
    </section>

    <section>
      <h2>Skills</h2>
      <ul>
        <li>Python, HTML, CSS</li>
        <li>Writing and communication</li>
        <li>Research and teamwork</li>
      </ul>
    </section>

    <section id="contact">
      <h2>Contact</h2>
      <p><a href="mailto:alex@example.com">Email me</a></p>
      <p><a href="https://github.com/YOURUSERNAME">GitHub profile</a></p>
      <p><a href="https://www.linkedin.com/in/YOURPROFILE/">LinkedIn profile</a></p>
    </section>
  </main>

  <footer>
    <p>© Alex Smith</p>
  </footer>
</body>
</html>
