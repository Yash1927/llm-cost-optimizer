import { Faq } from "@/components/site/Faq";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { Steps } from "@/components/site/Steps";
import { Estimator } from "@/components/workload/Estimator";

// One page: the promise, how it works, the form, the savings plan, then answers to common questions.
export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <Steps />
        <Estimator />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
