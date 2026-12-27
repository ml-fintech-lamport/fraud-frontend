import { Card, Heading } from "../components/UI";

export const FIGURE = "/visualizations/projection_class_separation.png";

export default function Projections() {
  return (
    <>
      <Heading eyebrow="MODEL INSIGHTS" title="Data projections">
        PCA, t-SNE and UMAP projections of the training data, coloured by class.
      </Heading>
      <div role="note" className="notice">
        <strong>Training sample: frauds are over-represented.</strong>
        <small>
          About 1 fraud for 50 legitimate transactions here, against about 1 in
          580 in reality. Visual density is not prevalence: no rate can be read
          from this image.
        </small>
      </div>
      <Card title="Class separation">
        <figure>
          <img
            src={FIGURE}
            width={2325}
            height={849}
            style={{ maxWidth: "100%", height: "auto" }}
            alt="Three scatter plots of the training sample, one per method (PCA, t-SNE, UMAP). Frauds form a compact core with a dispersed tail among the legitimate transactions."
          />
          <figcaption>
            Features V1 to V28 are already principal components of the original
            variables, so the PCA is a two-dimensional summary of an already
            rotated space. Weak separation on screen does not mean a model
            cannot classify: it works in 29 dimensions.
          </figcaption>
        </figure>
      </Card>
    </>
  );
}
