// app/privacy/page.js
import JuridiskSida, { Avsnitt, Lank, Stark, KONTAKT } from '../JuridiskSida';
import { hasAffiliateId } from '../../lib/booking';
import { anvanderClarity } from '../../lib/clarity';
import Kakinstallningar from '../Kakinstallningar';

// Samma villkor som för aviasales i app/Partnerlank.js: utan markör är
// länken en vanlig länk utan provision.
const aviasalesSparas = Boolean(process.env.NEXT_PUBLIC_TRAVELPAYOUTS_MARKER);

export const metadata = {
  title: 'Integritetspolicy — Alpkoll',
  // Beskrivningen följer brytaren i lib/clarity.js, så att Google inte
  // visar "inga kakor" när Clarity är påslaget.
  description: anvanderClarity
    ? 'Så hanterar Alpkoll dina uppgifter: inga konton, och kakor bara om du godkänner Microsoft Clarity. Övrig statistik är anonym och databasen ligger inom EU.'
    : 'Så hanterar Alpkoll dina uppgifter: inga konton, inga egna kakor, ingen spårning. Statistiken är anonym och databasen ligger inom EU.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <JuridiskSida titel="Integritetspolicy" uppdaterad="december 2026">
      <Avsnitt titel="Vilka vi är">
        <p>
          Alpkoll är ett jämförelseverktyg för skidorter som drivs från Sverige.
          Du når oss på <Lank href={`mailto:${KONTAKT}`}>{KONTAKT}</Lank>.
        </p>
      </Avsnitt>

      <Avsnitt titel="Vilka uppgifter vi samlar in">
        <p>
          <Stark>Så lite som möjligt.</Stark> Alpkoll kräver inget konto. Det enda vi
          sparar om dig i vår databas är det du själv skickar i formuläret för
          väntelistan till Skidkortet.
        </p>
        <p style={{ marginTop: 12 }}>
          <Stark>Besöksstatistik:</Stark> vi använder Vercel Web Analytics, som
          inte sätter kakor och inte samlar in personuppgifter. Den räknar
          anonyma sidvisningar — din IP-adress lagras inte, ingen enhet
          fingeravtrycks och inget följs mellan olika sajter.
        </p>
        <p style={{ marginTop: 12 }}>
          <Stark>Klick på knappar:</Stark> när du klickar på en knapp till en
          partner eller ett annat bolag, som Booking.com eller Snälltåget,
          sparar vi vilken knapp det var, vart den ledde, vilken sida den stod
          på och när. Vi sparar inte din IP-adress och sätter ingen kaka för det.
        </p>
        <p style={{ marginTop: 12 }}>
          <Stark>Länkar vidare:</Stark> när du klickar dig vidare till en
          tredjepartstjänst, till exempel Booking.com, kan den tjänsten sätta
          egna kakor på sin egen webbplats. Det ligger utanför vår kontroll,
          och där gäller deras integritetspolicy.
        </p>

        {anvanderClarity && (
          <p style={{ marginTop: 12 }}>
            <Stark>Om du godkänner det i kakrutan:</Stark> Microsoft Clarity
            registrerar hur du rör dig på sajten: klick, scroll, musrörelser,
            vilka sidor du besöker, din skärmstorlek och webbläsare. Microsoft
            tar också emot din IP-adress och räknar fram ungefär vilket land du
            är i. Det används för att se var sidorna är krångliga, i
            värmekartor och inspelningar av besök. Inspelningar sparas i 30
            dagar, klickdata och inspelningar vi markerar i 9 månader.
            Behandlingen vilar på ditt samtycke (artikel 6.1 a i GDPR), och du
            kan ta tillbaka det när som helst. Säger du nej, eller inget alls,
            laddas Clarity aldrig.
          </p>
        )}

        {/* Partnerna och nätverken här ska vara samma som i PARTNERS i
            app/Partnerlank.js. Får sajten en ny partner läggs den till här
            och på /affiliate-disclosure i samma ändring. Uppgifterna om vad
            nätverken sparar kommer från deras egna policyer, lästa
            2026-12-28: adtraction.com/privacy-policy och Travelpayouts
            Tools Privacy Policy. CJ-punkten följer SPARNING i lib/booking.js:
            utan spårning är Booking-länken en vanlig söklänk och ingenting
            skickas till CJ. Länkarna har rel="noreferrer", så webbläsaren
            skickar inte sidans adress; sidan framgår av spårningsnamnet i
            länken (Kiwitaxis kortlänk har inget). */}
        <p style={{ marginTop: 12 }}>
          <Stark>När du klickar på en länk märkt Annons:</Stark> länken visar
          partnern att du kom från Alpkoll, så att vi får provision om du
          bokar. Mätningen sköts av ett affiliatenätverk, som tar emot
          uppgifter från din webbläsare när du klickar. I länken kan det också
          stå vad du har valt, till exempel ort, datum, antal resande och
          barnens ålder, och vilken knapp du klickade på.
        </p>
        <p style={{ marginTop: 12 }}>
          Innan du klickar får nätverken inga uppgifter om dig. Söker du flyg i
          reseplaneraren kan vår server fråga Travelpayouts om priser, och
          skickar då bara flygplatser och datum.
        </p>
        <ul style={{ marginTop: 12, paddingLeft: 20 }}>
          {hasAffiliateId && (
            <li>
              <Stark>Booking.com, via CJ.</Stark> CJ drivs av Epsilon
              International UK Ltd. De tar emot din IP-adress, uppgifter om din
              webbläsare, tidpunkten och vilken sida på Alpkoll du kom från.
              Uppgifterna behandlas på servrar i USA med EU-kommissionens
              standardavtalsklausuler som skydd och sparas i upp till sex år.
            </li>
          )}
          <li style={{ marginTop: 10 }}>
            <Stark>Sembo, TT-Line, Rolfs Flyg &amp; Buss och Lindskrog, via
            Adtraction.</Stark> Adtraction AB är ett svenskt bolag. De kan
            behandla din IP-adress, webbläsare och operativsystem, tidpunkten
            och vilken sida på Alpkoll du kom från. Bokar du kan de också få ordernummer
            och belopp. Uppgifterna sparas i upp till tolv månader. Enligt
            Adtraction kan uppgifter ibland föras över till länder utanför EU,
            och deras kaka används bara om du säger ja till kakor hos partnern.{' '}
            <Lank href="https://adtraction.com/privacy-policy/">Adtractions policy</Lank>
          </li>
          <li style={{ marginTop: 10 }}>
            <Stark>Kiwitaxi, via Travelpayouts.</Stark> Travelpayouts drivs av
            Go Travel Un Limited i Hongkong. De tar emot din IP-adress,
            uppgifter om din webbläsare och att du kom från Alpkoll.
            Uppgifterna kan lagras både i och utanför EU. Travelpayouts anger
            ingen fast tid, utan sparar dem så länge de behövs för att bekräfta
            bokningen och räkna ut provisionen. Travelpayouts och Kiwitaxi kan
            sätta kakor när du klickar.{' '}
            <Lank href="https://support.travelpayouts.com/hc/en-us/articles/42058019787794-Travelpayouts-Tools-Privacy-Policy">Travelpayouts policy</Lank>
          </li>
          {aviasalesSparas && (
            <li style={{ marginTop: 10 }}>
              <Stark>Aviasales, via Travelpayouts.</Stark> Länken går direkt till
              Aviasales, med vårt partnernummer och vilken knapp du klickade på
              i adressen. Där gäller Aviasales egen policy.{' '}
              <Lank href="https://www.aviasales.com/privacy">Aviasales policy</Lank>
            </li>
          )}
        </ul>
        <p style={{ marginTop: 12 }}>
          Nätverken är själva personuppgiftsansvariga för det de samlar in.
          Vill du se eller få bort uppgifter hos dem vänder du dig till dem.
        </p>
      </Avsnitt>

      <Avsnitt titel="Väntelistan för Skidkortet" id="vantelistan">
        <p>
          På <Lank href="https://www.skidkortet.se">skidkortet.se</Lank> kan du skriva
          upp dig på väntelistan för Skidkortet, ett medlemskap med rabatt runt
          skidresan som Fabian Henningsson driver. Anmälan sparas i Alpkolls databas:
          din e-postadress, vad du åker (utför, längd eller båda), var du åker om du har
          valt det, var du hittade formuläret och när
          du skrev upp dig.
        </p>
        <p style={{ marginTop: 12 }}>
          Vi använder adressen bara för att berätta när Skidkortet startar och vad
          det ger. Det är bara Fabian Henningsson som använder listan, och den
          säljs inte. Om vi börjar använda en tjänst för att skicka mejlen skriver
          vi ut vilken här innan första utskicket. Uppgifterna sparas tills du ber
          oss ta bort dem, eller tills väntelistan stängs. Vi sparar uppgifterna för att du
          själv har bett om det, och du kan ta tillbaka det när som helst genom att
          mejla <Lank href="mailto:hej@skidkortet.se">hej@skidkortet.se</Lank>.
        </p>
      </Avsnitt>

      <Avsnitt titel="Var uppgifterna lagras">
        <p>
          Vår databas med skidorter, knappklick och väntelistan ligger hos Supabase
          i Stockholm (EU-regionen eu-north-1). Webbplatsen körs hos Vercel.
          Utöver uppgifterna på väntelistan lagras inga personuppgifter om
          besökare i något av systemen.
        </p>
        {anvanderClarity && (
          <p style={{ marginTop: 12 }}>
            Uppgifterna från Microsoft Clarity lagras hos Microsoft Corporation,
            också i USA. Microsoft deltar i EU–USA-ramverket för dataskydd,
            som EU-kommissionen godkänt för överföringar dit. För
            inspelningarna och värmekartorna är Microsoft vårt
            personuppgiftsbiträde. Kakan MUID, som Microsoft synkar via
            bing.com, använder Microsoft också för egna ändamål, och för den är
            Microsoft själva personuppgiftsansvariga.
          </p>
        )}
      </Avsnitt>

      <Avsnitt titel="Kakor" id="kakor">
        {anvanderClarity ? (
          <>
            <p>
              Alpkoll sätter kakor bara om du godkänner Microsoft Clarity i
              rutan som visas vid första besöket. Sajten fungerar likadant om
              du nekar. Ditt val gäller i tolv
              månader och sparas i din webbläsare (localStorage), inte i en kaka.
            </p>
            <p style={{ marginTop: 12 }}>Med ditt ja sätts:</p>
            <ul style={{ marginTop: 8, paddingLeft: 20 }}>
              <li><Stark>_clck</Stark> (alpkoll.se, ett år): ett slumpat ID som
                känner igen din webbläsare mellan besök.</li>
              <li><Stark>_clsk</Stark> (alpkoll.se, ett dygn): knyter ihop
                sidorna i ett besök till en inspelning.</li>
              <li><Stark>CLID, MUID med flera</Stark> (clarity.ms och bing.com,
                Microsofts egna kakor, ungefär ett år): känner igen webbläsaren
                hos Microsoft.</li>
            </ul>
            <p style={{ marginTop: 12 }}>
              Du kan ändra ditt val när som helst under{' '}
              <Kakinstallningar style={{
                font: 'inherit', color: '#D4A574',
              }} />{' '}
              i sidfoten. Ett nej raderar kakorna på alpkoll.se. Microsofts egna
              på clarity.ms och bing.com tar du bort i webbläsarens inställningar.
            </p>
            <p style={{ marginTop: 12 }}>
              Vercel Web Analytics och partnerlänkarna sätter inga kakor på
              alpkoll.se.
              Kartan på ortsidorna kommer från Google och laddas först när du
              klickar på Visa karta; då kan Google sätta sina kakor. Samma sak
              gäller reseplaneraren (Resan dit): Google laddas först när du
              klickar i adressfältet. På kartan med alla orter (/resa) laddas
              Google när du trycker Visa kartan eller klickar i adressfältet;
              webbläsaren minns sedan valet, så att kartan visas direkt nästa gång. Adressen du skriver skickas till Google
              för att räkna ut vägen och sparas inte av Alpkoll. Flygsökningen
              skickar bara flygplatskoder och datum till Ignav och Travelpayouts. Tjänster
              vi länkar till kan använda kakor på sina egna domäner.
            </p>
          </>
        ) : (
        <p>
          Alpkoll sätter inga egna kakor. Vi använder varken
          spårningskakor, annonskakor eller analyskakor, och därför finns det
          heller ingen kakruta att klicka bort. Det gäller även
          partnerlänkarna: de är vanliga länkar, och ingenting från vår
          partner laddas eller lagras medan du är kvar på Alpkoll. Kartan på
          ortsidorna kommer från Google och laddas först när du klickar på
          Visa karta; då kan Google sätta sina kakor. Samma sak gäller
          reseplaneraren (Resan dit): Google laddas först när du klickar i
          adressfältet. På kartan med alla orter (/resa) laddas Google när du
          trycker Visa kartan eller klickar i adressfältet; webbläsaren minns
          sedan valet, så att kartan visas direkt nästa gång. Adressen du skriver skickas till Google för att räkna
          ut vägen och sparas inte av Alpkoll. Flygsökningen skickar bara
          flygplatskoder och datum till Ignav och Travelpayouts. Tjänster vi länkar till
          kan använda kakor på sina egna domäner.
        </p>
        )}
      </Avsnitt>

      <Avsnitt titel="Dina rättigheter enligt GDPR">
        {anvanderClarity ? (
          <p>
            Har du godkänt Clarity finns uppgifter om ditt besök hos Microsoft
            under den tid som anges ovan, och har du skrivit upp dig på
            väntelistan finns det du skickade hos oss. Annars samlar vi inte
            in några personuppgifter. Du har rätt att:
          </p>
        ) : (
          <p>
            Utöver det du skickar om du skriver upp dig på väntelistan samlar
            vi inte in personuppgifter. Du har rätt att:
          </p>
        )}
        <ul style={{ marginTop: 8, paddingLeft: 20 }}>
          <li>begära tillgång till dina uppgifter</li>
          <li>begära rättelse eller radering av dem</li>
          <li>invända mot behandlingen</li>
          {anvanderClarity && <li>ta tillbaka ditt samtycke till Clarity</li>}
          <li>ta tillbaka ditt samtycke till väntelistan</li>
          <li>lämna klagomål till Integritetsskyddsmyndigheten (IMY)</li>
        </ul>
        <p style={{ marginTop: 12 }}>
          Hör av dig till <Lank href={`mailto:${KONTAKT}`}>{KONTAKT}</Lank> i
          frågor som rör personuppgifter.
        </p>
      </Avsnitt>

      <Avsnitt titel="Ändringar i policyn">
        <p>
          Vi kan komma att uppdatera den här policyn. Datumet högst upp på
          sidan visar när den senast ändrades.
        </p>
      </Avsnitt>
    </JuridiskSida>
  );
}
