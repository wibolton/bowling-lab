import { Finale } from '../components/Finale';
import { References, Tag } from '../components/ui';
import { ChapterHeader, NextChapter } from '../story';

export default function FullDelivery() {
  return (
    <>
      <div className="wrap">
        <ChapterHeader path="/delivery" />
        <Finale />
        <p style={{ marginTop: 24 }}>
          These results are only as good as their links. Drag and air density are standard physics <Tag kind="measured" />; the sunshine-to-turbulence step is an idea to test <Tag kind="hypothesis" />;
          the seam’s bite and the sizes of most coefficients are ours <Tag kind="assumption" />. The seam keeps its angle after the bounce, and past the popping crease the ball is carried on in a straight line to the stumps.
        </p>
      </div>
      <NextChapter path="/delivery" />
      <References ids={['grimshaw', 'howard', 'james2005', 'carre1999', 'james2012', 'mehta2005', 'barton']} />
    </>
  );
}
