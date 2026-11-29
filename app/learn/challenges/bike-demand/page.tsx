import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Bike, Download } from "lucide-react";
import { firstOlympiadTask as task } from "@/lib/learning/first-olympiad-task";
import { learningMetadata } from "@/lib/learning/seo";
import SpotTheLeak from "./spot-the-leak";
import styles from "./task.module.css";

export const dynamic = "error";
export const metadata: Metadata = {
  title: "Try Your First Olympiad Task · Bike Demand",
  description: "Run a bike demand baseline, make one change and compare MAE on the same held-out dates. A free KAIZ olympiad-style task with a CPU starter notebook.",
  ...learningMetadata(task.href),
};

export default function BikeDemandTask() {
  return <article className={styles.page}>
    <nav aria-label="Task context" className={styles.context}>
      <Link href={task.lessonHref}><ArrowLeft size={16} aria-hidden="true"/>Back to Model Evaluation</Link>
      <Link href="/roadmaps/beginner">Beginner core</Link>
    </nav>
    <header className={styles.header}>
      <p className={styles.eyebrow}>BEGINNER / INDEPENDENT PRACTICE</p>
      <h1>Try Your First Olympiad Task</h1>
      <p className={styles.subtitle}><Bike size={24} aria-hidden="true"/>Bike Demand</p>
      <p className={styles.intro}>You trained and evaluated your first model. Now use a new dataset: predict daily bike rentals, make one change and explain what happened.</p>
      <ul className={styles.tags} aria-label="Task facts"><li>Olympiad-style · KAIZ original</li><li>Regression · MAE ↓</li><li>731 days · CPU only</li><li>About 30–45 min</li></ul>
      <div className={styles.downloads}>
        <a className={styles.primary} href={task.notebookHref} download><Download size={18} aria-hidden="true"/>Download starter notebook</a>
        <a className={styles.secondary} href={task.dataHref} download>Download day.csv</a>
      </div>
      <p className={styles.note}>Free · no KAIZ account or API key. Run the notebook in Python; results are checked there.</p>
    </header>
    <section className={styles.brief} aria-labelledby="brief-title">
      <h2 id="brief-title">The challenge</h2>
      <p>A bike-sharing operator needs an estimate of daily demand. Given calendar information and supplied weather, predict <code>cnt</code>, the total number of rentals that day. Train on the earlier dates and evaluate on the later dates.</p>
      <dl className={styles.rules}>
        <div><dt>Metric</dt><dd>Mean absolute error (MAE), in rentals per day. Lower is better.</dd></div>
        <div><dt>Training</dt><dd>1 Jan 2011 – 30 Jun 2012 · 547 days</dd></div>
        <div><dt>Held-out validation</dt><dd>1 Jul – 31 Dec 2012 · 184 days. Keep these dates fixed.</dd></div>
        <div><dt>Baseline</dt><dd>Decision tree regressor · max_depth = 2 · random_state = 42</dd></div>
      </dl>
      <p className={styles.formula}><strong>MAE = mean(|actual − predicted|).</strong> Predicting 80 and 230 when the true counts are 100 and 200 gives MAE = 25 rentals/day.</p>
    </section>
    <section className={styles.workflow} aria-labelledby="workflow-title">
      <h2 id="workflow-title">Your first experiment</h2>
      <ol>
        <li><span className={styles.number}>01</span><div><h3>Open your workspace</h3><p>Download both files into the same folder. Open the <code>.ipynb</code> in Jupyter and choose your Python kernel. The notebook also downloads from UCI if the CSV is missing.</p>
          <details className={styles.disclosure}><summary>First time opening a notebook?</summary><p>With Python 3.10–3.13 installed, open a terminal in your downloaded folder. On macOS/Linux:</p><pre><code>{"python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install pandas==2.2.3 scikit-learn==1.6.1 notebook\npython -m notebook"}</code></pre><p>On Windows, use <code>py -m venv .venv</code>, then <code>.venv\Scripts\Activate.ps1</code>, followed by the same install and notebook commands. In Jupyter, open the downloaded notebook and select <strong>Run → Run All Cells</strong>.</p><p>Package installation needs internet once. With packages installed and the CSV beside the notebook, the experiment can run offline. No GPU is needed.</p></details>
        </div></li>
        <li><span className={styles.number}>02</span><div><h3>Run the baseline</h3><p>Run all cells unchanged. Record the baseline MAE. You will see a prompt to choose your second attempt; this is expected. Training uses only earlier dates.</p><p className={styles.note}>Iris predicted a class. Here you predict a number, so use a regressor and MAE instead of accuracy. The notebook explains each step.</p></div></li>
        <li><span className={styles.number}>03</span><div><h3>Change one thing</h3><p>Write a hypothesis first. In step 3 of the notebook, replace <code>candidate_max_depth = None</code> with a positive integer other than 2. Keep the features, dates and random seed unchanged, then run all cells again.</p><details className={styles.disclosure}><summary>Need a hint about tree depth?</summary><p>Depth controls how many questions the tree can ask along a path. A larger depth can capture more detail, but it can also overfit. Choose a value and predict which effect you expect before running it.</p></details></div></li>
        <li><span className={styles.number}>04</span><div><h3>Compare and explain</h3><p>The notebook prints both MAEs on the same 184 days, the change in MAE and the largest errors. Complete its final reflection: what changed, did it help, why might that be, and what is one limitation?</p><p className={styles.success}>Done = two measured attempts + one explained change. A worse second score is still a useful experiment.</p></div></li>
      </ol>
    </section>
    <SpotTheLeak lessonHref={task.lessonHref} />
    <details className={styles.disclosure}><summary>Fair evaluation &amp; task limits</summary><div className={styles.disclosureBody}>
      <p>Never use <code>casual</code> or <code>registered</code>: their sum is the target. The notebook uses only year, month, working day, weather category, temperature, humidity and wind speed. Do not train on the held-out rows or change the split to improve a score.</p>
      <p>Weather here is observed, supplied information. This exercise estimates demand conditional on that weather; a real day-ahead system would need weather forecasts available at prediction time.</p>
      <p>Because you compare a change on these dates, they are validation data. Repeated tuning can overfit them. An unbiased final score needs another unseen period. This practice has no hidden test, official points, submission server or automatic mastery credit.</p>
    </div></details>
    <details className={styles.disclosure}><summary>After your attempt · reveal a reference experiment</summary><div className={styles.disclosureBody}>
      <p>Try <code>candidate_max_depth = 5</code>, keeping everything else fixed. Run the notebook to measure both scores yourself. More detailed rules may help on these dates; they are not guaranteed to work better in another period.</p>
      <p>Compare your explanation with the largest errors. A score alone does not tell you whether the model understands demand.</p>
    </div></details>
    <section className={styles.source} aria-labelledby="source-title"><h2 id="source-title">Data &amp; attribution</h2><p>Fanaee-T, H. (2013). <a href={task.sourceHref} target="_blank" rel="noopener noreferrer">Bike Sharing · UCI Machine Learning Repository ↗</a>. <a href="https://doi.org/10.24432/C5W894" target="_blank" rel="noopener noreferrer">DOI: 10.24432/C5W894</a>.</p><p>The unchanged daily CSV covers Capital Bikeshare in 2011–2012. Licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. KAIZ authored this olympiad-style exercise and chose the features and split. It is not an official olympiad problem or endorsed by the data provider.</p><a href={`${task.href}/ATTRIBUTION.txt`} download>Download source and integrity notes</a></section>
    <nav className={styles.footer} aria-label="Continue after the task"><Link className={styles.secondary} href={task.lessonHref}><ArrowLeft size={16} aria-hidden="true"/>Return to Model Evaluation</Link><Link href="/roadmaps/beginner">Review the Beginner core</Link><Link href="/problems">Explore the problem archive<ArrowRight size={16} aria-hidden="true"/></Link></nav>
  </article>;
}
