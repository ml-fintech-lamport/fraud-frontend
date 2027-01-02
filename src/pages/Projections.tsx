import { Card, Heading } from "../components/UI";

// Copied unchanged from fraud-ml-research, reports/visualization/.
export const FIGURES = [
  {
    title: "Class separation",
    src: "/visualizations/projection_class_separation.png",
    width: 2325,
    height: 849,
    alt: "Three scatter plots of the training sample, one per method (PCA, t-SNE, UMAP). Frauds form a compact core with a dispersed tail among the legitimate transactions.",
    caption:
      "Features V1 to V28 are already principal components of the original variables, so the PCA is a two-dimensional summary of an already rotated space. Weak separation on screen does not mean a model cannot classify: it works in 29 dimensions.",
  },
  {
    title: "Model errors",
    src: "/visualizations/projection_model_errors.png",
    width: 2325,
    height: 849,
    alt: "The same three projections, coloured by the result of the model. Detected frauds are grouped in the compact core; most missed frauds are scattered one by one among the legitimate transactions.",
    caption:
      "Out-of-fold predictions of the calibrated XGBoost model at threshold 0.5: each point is judged by a model that had not seen it. Of the 378 frauds, 309 are detected and 69 are missed; 12 legitimate transactions raise a false alert.",
  },
  {
    title: "Risk score",
    src: "/visualizations/projection_risk_score.png",
    width: 2400,
    height: 864,
    alt: "The same three projections, coloured by fraud probability from 0 (light blue) to 1 (dark blue). High scores are concentrated in the compact core of frauds.",
    caption:
      "Out-of-fold fraud probability of the same model. Points with a high score are drawn last so that they stay visible.",
  },
];

export default function Projections() {
  return (
    <>
      <Heading eyebrow="MODEL INSIGHTS" title="Data projections">
        PCA, t-SNE and UMAP projections of the training data: classes, model
        errors and risk score.
      </Heading>
      <div role="note" className="notice">
        <strong>Training sample: frauds are over-represented.</strong>
        <small>
          About 1 fraud for 50 legitimate transactions here, against about 1 in
          580 in the original ULB credit card dataset (492 frauds out of 284,807
          transactions). Visual density is not prevalence: no rate can be read
          from these images. In t-SNE, distances between groups and their sizes
          have no meaning.
        </small>
      </div>
      {FIGURES.map(({ title, caption, ...image }) => (
        <Card key={image.src} title={title}>
          <figure>
            <img {...image} style={{ maxWidth: "100%", height: "auto" }} />
            <figcaption>{caption}</figcaption>
          </figure>
        </Card>
      ))}
    </>
  );
}
