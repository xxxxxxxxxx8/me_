require 'rexml/document'
require 'nokogiri'
puts "ruby #{RUBY_VERSION} | rexml #{REXML::VERSION} | nokogiri #{Nokogiri::VERSION} | libxml2 #{Nokogiri::VERSION_INFO.dig('libxml','loaded')}"

def look(label, xml)
  r = REXML::Document.new(xml).root.elements.to_a.first
  n = Nokogiri::XML(xml).root.element_children.first
  puts "\n#{label}"
  puts "  REXML     sees xmlns = #{r.namespace.inspect}"
  puts "  Nokogiri  sees xmlns = #{n.namespace&.href.inspect}"
end
doc = ->(a, b) { %(<!DOCTYPE r [ <!ATTLIST x xmlns CDATA "#{a}" xmlns CDATA "#{b}"> ]>\n<r><x/></r>) }
look('duplicate in ONE attlist: urn:one, urn:two', doc.('urn:one', 'urn:two'))
look('control, order swapped:   urn:two, urn:one', doc.('urn:two', 'urn:one'))
look('control, single value:    urn:one, urn:one', doc.('urn:one', 'urn:one'))
