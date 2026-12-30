import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { checkMap, compareMaps } from '../lib/check'
import { publishDraft, restoreVersion, saveDraft, useStore } from '../lib/store'
import { clock, FULL } from './parts'

export function Release() {
  const { map, draft, versions, live, log, closures } = useStore()
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const [asking, setAsking] = useState<number | 'draft' | null>(null)
  const changes = draft ? compareMaps(map, draft) : []
  const issues = draft ? checkMap(draft) : []
  const errors = issues.filter((i) => i.level === 'error')

  const publish = () => {
    const id = publishDraft(note.trim())
    setMessage(id ? `Khách đang dùng bản ${id}. Ai đang đi dở vẫn theo bản cũ đến khi tới nơi.` : FULL)
    if (id) setNote('')
  }

  return (
    <main className="release">
      <h1>Phát hành</h1>
      <p role="status" className={message ? 'said' : undefined}>
        {message}
      </p>

      {draft ? (
        <div className="release-draft">
          <section>
            <h2>Thay đổi so với bản {live}</h2>
            {changes.length ? (
              <ul className="rows">
                {changes.map((c, i) => (
                  <li key={i}>
                    <p>{c.text}</p>
                    <span>Tầng {c.floor}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Bản nháp đang giống hệt bản khách dùng.</p>
            )}
          </section>

          <section>
            <h2>Kiểm tra</h2>
            {issues.length ? (
              <ul className="rows">
                {issues.map((i, n) => (
                  <li key={n} className={`issue-${i.level}`}>
                    {i.level === 'error' ? <CircleAlert size={22} aria-label="Phải sửa" /> : <TriangleAlert size={22} aria-label="Nên sửa" />}
                    <p>{i.text}</p>
                    <Link className="btn" to={`/quan-tri/ban-do?tang=${i.floor}${i.pick ? `&chon=${encodeURIComponent(i.pick)}` : ''}`}>
                      Sửa
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="passed">
                <CircleCheck size={22} aria-hidden />
                Từ cửa chính đi tới được mọi nơi. Không có phòng chồng nhau hay lối đi xuyên phòng.
              </p>
            )}

            <label className="field">
              Ghi chú cho bản này
              <input type="text" value={note} autoComplete="off" onChange={(e) => setNote(e.target.value)} />
            </label>
            {errors.length > 0 && <p className="blocked">Còn {errors.length} lỗi phải sửa trước khi phát hành.</p>}
            {closures.length > 0 && <p>{closures.length} lối đang đóng vẫn tiếp tục đóng trên bản mới.</p>}
            <button type="button" className="btn btn-main" disabled={errors.length > 0 || !changes.length} onClick={publish}>
              Phát hành cho khách
            </button>
            {asking === 'draft' ? (
              <div className="ask-row">
                <strong>Bỏ hết thay đổi?</strong>
                <button type="button" className="btn" autoFocus onClick={() => setAsking(null)}>
                  Giữ bản nháp
                </button>
                <button
                  type="button"
                  className="btn btn-stop"
                  onClick={() => {
                    saveDraft(null, 'Bỏ bản nháp')
                    setAsking(null)
                    setMessage('Đã bỏ bản nháp.')
                  }}
                >
                  Bỏ
                </button>
              </div>
            ) : (
              <button type="button" className="btn" onClick={() => setAsking('draft')}>
                Bỏ bản nháp
              </button>
            )}
          </section>
        </div>
      ) : (
        <p>
          Chưa có bản nháp nào chờ phát hành. <Link to="/quan-tri/ban-do">Sửa bản đồ</Link> để tạo bản nháp.
        </p>
      )}

      <section>
        <h2>Các bản đã phát hành</h2>
        <ul className="rows">
          {[...versions].reverse().map((v) => (
            <li key={v.id}>
              <p>
                <strong>Bản {v.id}</strong>
                {clock(v.at)}
                {v.note && `. ${v.note}`}
              </p>
              {v.id === live ? (
                <span className="using">Khách đang dùng</span>
              ) : asking === v.id ? (
                <span className="ask-row">
                  <button type="button" className="btn" autoFocus onClick={() => setAsking(null)}>
                    Thôi
                  </button>
                  <button
                    type="button"
                    className="btn btn-solid"
                    onClick={() => {
                      setMessage(restoreVersion(v.id) ? `Khách đã quay lại dùng bản ${v.id}.` : FULL)
                      setAsking(null)
                    }}
                  >
                    Đổi sang bản {v.id}
                  </button>
                </span>
              ) : (
                <button type="button" className="btn" onClick={() => setAsking(v.id)}>
                  Dùng lại bản này
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Nhật ký</h2>
        {log.length ? (
          <ul className="rows log">
            {log.slice(0, 20).map((l, i) => (
              <li key={i}>
                <time dateTime={new Date(l.at).toISOString()}>{clock(l.at)}</time>
                <p>{l.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa có hoạt động nào.</p>
        )}
      </section>
    </main>
  )
}
